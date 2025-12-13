import { Context, Effect, Layer, Data } from "effect"
import { ChatOpenAI } from "@langchain/openai"
import { StateGraph, START, END, Annotation } from "@langchain/langgraph"
import { HumanMessage, AIMessage, BaseMessage } from "@langchain/core/messages"

export class WeatherPredictionError extends Data.TaggedError("WeatherPredictionError")<{
  message: string
}> {}

export interface WeatherPrediction {
  location: string
  prediction: string
  temperature: string | undefined
  conditions: string | undefined
  confidence: string
}

const WeatherState = Annotation.Root({
  messages: Annotation<BaseMessage[]>({
    reducer: (x, y) => x.concat(y),
  }),
  location: Annotation<string>(),
  prediction: Annotation<string>(),
})

export class WeatherService extends Context.Tag("WeatherService")<
  WeatherService,
  {
    predictWeather: (location: string) => Effect.Effect<WeatherPrediction, WeatherPredictionError>
  }
>() {}

const createWeatherGraph = () => {
  const model = new ChatOpenAI({
    modelName: "gpt-4o-mini",
    temperature: 0.7,
  })

  const analyzeLocation = async (state: typeof WeatherState.State) => {
    const response = await model.invoke([
      new HumanMessage(
        `You are a weather prediction assistant. Analyze the weather request for: ${state.location}. 
         Provide a realistic weather prediction including temperature, conditions, and your confidence level.
         Format your response as: Temperature: X, Conditions: Y, Confidence: Z%`
      ),
    ])
    return {
      messages: [response],
      prediction: response.content as string,
    }
  }

  const graph = new StateGraph(WeatherState)
    .addNode("analyze", analyzeLocation)
    .addEdge(START, "analyze")
    .addEdge("analyze", END)

  return graph.compile()
}

export const WeatherServiceLive = Layer.succeed(
  WeatherService,
  WeatherService.of({
    predictWeather: (location: string) =>
      Effect.tryPromise({
        try: async () => {
          const graph = createWeatherGraph()
          const result = await graph.invoke({
            messages: [],
            location,
            prediction: "",
          })

          const predictionText = result.prediction
          
          const tempMatch = predictionText.match(/Temperature:\s*([^,\n]+)/i)
          const conditionsMatch = predictionText.match(/Conditions:\s*([^,\n]+)/i)
          const confidenceMatch = predictionText.match(/Confidence:\s*([^,\n%]+%?)/i)

          return {
            location,
            prediction: predictionText,
            temperature: tempMatch?.[1]?.trim(),
            conditions: conditionsMatch?.[1]?.trim(),
            confidence: confidenceMatch?.[1]?.trim() || "Medium",
          }
        },
        catch: (error) =>
          new WeatherPredictionError({
            message: error instanceof Error ? error.message : "Failed to predict weather",
          }),
      }),
  })
)
