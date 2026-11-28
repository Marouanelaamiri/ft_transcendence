import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { ValidationPipe } from "@nestjs/common";
// import cookieParser from "cookie-parser";
import cookieParser = require("cookie-parser");

async function crt0() {
  const app = await NestFactory.create(AppModule);
  // this when browser send Cookie: access_token=eyJhbG
  // Cookie parser makes it available to backend code through
  // req.cookies.access_token

  app.use(cookieParser());
  
  app.enableCors({
    origin: ["http://localhost:5173", "http://localhost:8080"], //Allows your frontend origin
    credentials: true, //Allows credentialed requests, including cookies
  });
  // Run document flush and Prisma shutdown hooks on SIGTERM/SIGINT.
  app.enableShutdownHooks();

  //whitelist : only DTO fields are accepted
  // forbidenNonwhitelisted : unknown fields return 400
  // transform → Nest can transform incoming request data into DTO types
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  await app.listen(3000);
  console.log("NestJS Backend is running on port 3000");
}
crt0();
