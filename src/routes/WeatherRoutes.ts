import { HttpRouter, HttpServerRequest, HttpServerResponse } from "@effect/platform"
import { Effect, Schema } from "effect"
import { WeatherService, WeatherPredictionError } from "../services/WeatherService.js"

const WeatherRequestSchema = Schema.Struct({
  location: Schema.String.pipe(Schema.minLength(1)),
})

export const WeatherRoutes = HttpRouter.empty.pipe(
  HttpRouter.post(
    "/weather/predict",
    Effect.gen(function* () {
      const request = yield* HttpServerRequest.HttpServerRequest
      const body = yield* request.json
      const parsed = yield* Schema.decodeUnknown(WeatherRequestSchema)(body).pipe(
        Effect.mapError(() => new WeatherPredictionError({ message: "Invalid request: location is required" }))
      )
      
      const weatherService = yield* WeatherService
      const prediction = yield* weatherService.predictWeather(parsed.location)
      
      return yield* HttpServerResponse.json({
        success: true,
        data: prediction,
      })
    }).pipe(
      Effect.catchTags({
        WeatherPredictionError: (e) => HttpServerResponse.json({ success: false, error: e.message }, { status: 400 }),
      }),
      Effect.catchAll((e) => HttpServerResponse.json({ success: false, error: "Internal server error" }, { status: 500 }))
    )
  ),
  HttpRouter.get(
    "/weather/predict/:location",
    Effect.gen(function* () {
      const request = yield* HttpServerRequest.HttpServerRequest
      const url = new URL(request.url, "http://localhost")
      const pathParts = url.pathname.split("/")
      const location = decodeURIComponent(pathParts[pathParts.length - 1] ?? "")
      
      if (!location) {
        return yield* HttpServerResponse.json({ success: false, error: "Location is required" }, { status: 400 })
      }
      
      const weatherService = yield* WeatherService
      const prediction = yield* weatherService.predictWeather(location)
      
      return yield* HttpServerResponse.json({
        success: true,
        data: prediction,
      })
    }).pipe(
      Effect.catchTags({
        WeatherPredictionError: (e) => HttpServerResponse.json({ success: false, error: e.message }, { status: 400 }),
      }),
      Effect.catchAll((e) => HttpServerResponse.json({ success: false, error: "Internal server error" }, { status: 500 }))
    )
  )
)
