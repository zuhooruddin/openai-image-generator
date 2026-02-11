# OpenAI Image Generator

A Next.js application for generating images using OpenAI's DALL-E API.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create a `.env.local` file in the root directory and add your OpenAI API key:
```
OPENAI_API_KEY=your-api-key-here
```

3. Run the development server:
```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Features

- Generate images using DALL-E 3
- Choose from different image sizes (Square, Landscape, Portrait)
- View and download generated images
- Beautiful, modern UI with gradient backgrounds

## API Route

The application uses a Next.js API route at `/api/generate-image` that securely handles the OpenAI API calls on the server side, keeping your API key safe.


