import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

export async function POST(request: NextRequest) {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: 'OpenAI API key is not configured' },
        { status: 500 }
      );
    }

    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    const { prompt, size, width, height, n = 1 } = await request.json();

    if (!prompt) {
      return NextResponse.json(
        { error: 'Prompt is required' },
        { status: 400 }
      );
    }

    // If custom width/height are provided, use DALL-E 2
    if (width && height) {
      // Validate dimensions - must be positive numbers
      const widthNum = Math.round(Number(width));
      const heightNum = Math.round(Number(height));
      
      if (isNaN(widthNum) || isNaN(heightNum) || widthNum <= 0 || heightNum <= 0) {
        return NextResponse.json(
          { error: 'Width and height must be positive numbers' },
          { status: 400 }
        );
      }

      // DALL-E 2 supports dimensions that are 256, 512, or 1024
      // Round to nearest valid size if needed
      const validSizes = [256, 512, 1024];
      const roundToValidSize = (dim: number) => {
        return validSizes.reduce((prev, curr) => 
          Math.abs(curr - dim) < Math.abs(prev - dim) ? curr : prev
        );
      };

      const roundedWidth = roundToValidSize(widthNum);
      const roundedHeight = roundToValidSize(heightNum);

      // Warn if dimensions were rounded
      const wasRounded = roundedWidth !== widthNum || roundedHeight !== heightNum;

      // DALL-E 2 supports any combination of 256, 512, 1024
      const customSize = `${roundedWidth}x${roundedHeight}`;

      try {
        console.log('Generating DALL-E 2 image:', { prompt: prompt.trim(), size: customSize, n });
        const response = await openai.images.generate({
          model: 'dall-e-2',
          prompt: prompt.trim(),
          n: Math.min(Math.max(1, n), 10), // DALL-E 2 supports 1-10 images
          size: customSize as any,
        });

        console.log('DALL-E 2 response received:', { imageCount: response.data?.length });

        if (!response.data || response.data.length === 0) {
          throw new Error('No images were generated');
        }

        return NextResponse.json({
          success: true,
          images: response.data,
          ...(wasRounded && { 
            warning: `Dimensions rounded to ${roundedWidth}x${roundedHeight} (DALL-E 2 supports 256, 512, or 1024px)` 
          }),
        });
      } catch (apiError: any) {
        console.error('DALL-E 2 API error:', apiError);
        throw apiError;
      }
    }

    // Use DALL-E 3 for preset sizes
    const dallE3Sizes = ['1024x1024', '1792x1024', '1024x1792'];
    const selectedSize = size || '1024x1024';

    if (!dallE3Sizes.includes(selectedSize)) {
      return NextResponse.json(
        { error: 'Invalid size. Use preset sizes or provide custom width/height' },
        { status: 400 }
      );
    }

    try {
      console.log('Generating DALL-E 3 image:', { prompt: prompt.trim(), size: selectedSize });
      const response = await openai.images.generate({
        model: 'dall-e-3',
        prompt: prompt.trim(),
        n: 1, // DALL-E 3 only supports n=1
        size: selectedSize as '1024x1024' | '1792x1024' | '1024x1792',
        quality: 'standard', // Can be 'standard' or 'hd'
      });

      console.log('DALL-E 3 response received:', { imageCount: response.data?.length });

      if (!response.data || response.data.length === 0) {
        throw new Error('No images were generated');
      }

      return NextResponse.json({
        success: true,
        images: response.data,
      });
    } catch (apiError: any) {
      console.error('DALL-E 3 API error:', apiError);
      throw apiError;
    }
  } catch (error: any) {
    console.error('OpenAI API error:', error);
    console.error('Error type:', error?.constructor?.name);
    console.error('Error details:', JSON.stringify(error, null, 2));
    
    // Extract more detailed error information
    let errorMessage = 'Failed to generate image';
    let errorDetails = null;
    let statusCode = 500;

    // Handle OpenAI SDK errors
    if (error?.status) {
      statusCode = error.status;
    }

    // Try different error formats
    if (error?.message) {
      errorMessage = error.message;
    } else if (error?.error?.message) {
      errorMessage = error.error.message;
    } else if (typeof error === 'string') {
      errorMessage = error;
    }

    // Extract details
    if (error?.error) {
      errorDetails = error.error;
    } else if (error?.response?.data) {
      errorDetails = error.response.data;
    }

    return NextResponse.json(
      { 
        error: errorMessage,
        details: errorDetails
      },
      { status: statusCode }
    );
  }
}

