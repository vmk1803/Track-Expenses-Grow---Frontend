import { ReadableStream, TransformStream, WritableStream } from "node:stream/web";
import { TextDecoder, TextEncoder } from "node:util";

// jsdom leaves out the web streams and text codecs the AI SDK needs when it loads.
Object.assign(globalThis, {
  ReadableStream,
  TransformStream,
  WritableStream,
  TextDecoder,
  TextEncoder,
});
