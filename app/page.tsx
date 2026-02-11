'use client';

import { useState } from 'react';
import Image from 'next/image';

interface GeneratedImage {
  url: string;
  revised_prompt?: string;
}

export default function Home() {
  const [prompt, setPrompt] = useState('');
  const [sizeMode, setSizeMode] = useState<'preset' | 'custom'>('preset');
  const [size, setSize] = useState('1024x1024');
  const [customWidth, setCustomWidth] = useState(1024);
  const [customHeight, setCustomHeight] = useState(1024);
  const [loading, setLoading] = useState(false);
  const [images, setImages] = useState<GeneratedImage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError('Please enter a prompt');
      return;
    }

    // Validate custom dimensions if in custom mode
    if (sizeMode === 'custom') {
      if (!customWidth || customWidth <= 0 || !customHeight || customHeight <= 0) {
        setError('Please enter valid width and height values (greater than 0)');
        return;
      }
    }

    setLoading(true);
    setError(null);
    setWarning(null);
    setImages([]);

    try {
      const body: any = { prompt };
      
      if (sizeMode === 'custom') {
        body.width = customWidth;
        body.height = customHeight;
      } else {
        body.size = size;
      }

      const response = await fetch('/api/generate-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      // Check if response is JSON
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text();
        throw new Error(`Server error: ${text.substring(0, 200)}`);
      }

      const data = await response.json();

      if (!response.ok) {
        const errorMsg = data.error || 'Failed to generate image';
        const details = data.details ? ` Details: ${JSON.stringify(data.details)}` : '';
        throw new Error(errorMsg + details);
      }

      if (!data.images || data.images.length === 0) {
        throw new Error('No images were generated. Please try again.');
      }

      setImages(data.images || []);
      if (data.warning) {
        setWarning(data.warning);
      }
    } catch (err: any) {
      const errorMsg = err.message || 'An error occurred while generating the image';
      setError(errorMsg);
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold text-white text-center mb-8">
          OpenAI Image Generator
        </h1>

        <div className="bg-white/10 backdrop-blur-lg rounded-lg p-6 mb-6 shadow-xl">
          <div className="space-y-4">
            <div>
              <label className="block text-white font-medium mb-2">
                Image Prompt
              </label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe the image you want to generate..."
                className="w-full px-4 py-3 rounded-lg bg-white/20 text-white placeholder-white/60 border border-white/30 focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none"
                rows={4}
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-white font-medium mb-2">
                Size Mode
              </label>
              <div className="flex gap-2 mb-3">
                <button
                  type="button"
                  onClick={() => setSizeMode('preset')}
                  className={`flex-1 py-2 px-4 rounded-lg transition-colors ${
                    sizeMode === 'preset'
                      ? 'bg-blue-500 text-white'
                      : 'bg-white/20 text-white hover:bg-white/30'
                  }`}
                  disabled={loading}
                >
                  Preset Sizes
                </button>
                <button
                  type="button"
                  onClick={() => setSizeMode('custom')}
                  className={`flex-1 py-2 px-4 rounded-lg transition-colors ${
                    sizeMode === 'custom'
                      ? 'bg-blue-500 text-white'
                      : 'bg-white/20 text-white hover:bg-white/30'
                  }`}
                  disabled={loading}
                >
                  Custom Size
                </button>
              </div>

              {sizeMode === 'preset' ? (
                <select
                  value={size}
                  onChange={(e) => setSize(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg bg-white/20 text-white border border-white/30 focus:outline-none focus:ring-2 focus:ring-blue-400"
                  disabled={loading}
                >
                  <optgroup label="DALL-E 3 (High Quality)">
                    <option value="1024x1024">Square (1024x1024)</option>
                    <option value="1792x1024">Landscape (1792x1024)</option>
                    <option value="1024x1792">Portrait (1024x1792)</option>
                  </optgroup>
                </select>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-white/80 text-sm mb-1">
                      Width (px)
                    </label>
                    <input
                      type="number"
                      value={customWidth || ''}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (value === '') {
                          setCustomWidth(0);
                          return;
                        }
                        const numValue = parseInt(value, 10);
                        if (!isNaN(numValue) && numValue >= 1 && numValue <= 2048) {
                          setCustomWidth(numValue);
                        }
                      }}
                      onBlur={(e) => {
                        if (!customWidth || customWidth < 1) {
                          setCustomWidth(256);
                        }
                      }}
                      min="1"
                      max="2048"
                      step="1"
                      className="w-full px-4 py-3 rounded-lg bg-white/20 text-white border border-white/30 focus:outline-none focus:ring-2 focus:ring-blue-400 placeholder-white/40"
                      placeholder="256"
                      disabled={loading}
                    />
                  </div>
                  <div>
                    <label className="block text-white/80 text-sm mb-1">
                      Height (px)
                    </label>
                    <input
                      type="number"
                      value={customHeight || ''}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (value === '') {
                          setCustomHeight(0);
                          return;
                        }
                        const numValue = parseInt(value, 10);
                        if (!isNaN(numValue) && numValue >= 1 && numValue <= 2048) {
                          setCustomHeight(numValue);
                        }
                      }}
                      onBlur={(e) => {
                        if (!customHeight || customHeight < 1) {
                          setCustomHeight(256);
                        }
                      }}
                      min="1"
                      max="2048"
                      step="1"
                      className="w-full px-4 py-3 rounded-lg bg-white/20 text-white border border-white/30 focus:outline-none focus:ring-2 focus:ring-blue-400 placeholder-white/40"
                      placeholder="256"
                      disabled={loading}
                    />
                  </div>
                </div>
              )}
              {sizeMode === 'custom' && (
                <p className="text-white/60 text-xs mt-2">
                  Custom sizes use DALL-E 2. Recommended: 256, 512, or 1024 pixels. Max: 2048px.
                </p>
              )}
            </div>

            <button
              onClick={handleGenerate}
              disabled={loading || !prompt.trim()}
              className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white font-semibold py-3 px-6 rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
            >
              {loading ? 'Generating...' : 'Generate Image'}
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-500/20 border border-red-500 text-white px-4 py-3 rounded-lg mb-6">
            <p className="font-medium">Error: {error}</p>
          </div>
        )}

        {warning && (
          <div className="bg-yellow-500/20 border border-yellow-500 text-white px-4 py-3 rounded-lg mb-6">
            <p className="font-medium">⚠️ Warning: {warning}</p>
          </div>
        )}

        {images.length > 0 && (
          <div className="space-y-6">
            {images.map((image, index) => (
              <div
                key={index}
                className="bg-white/10 backdrop-blur-lg rounded-lg p-6 shadow-xl"
              >
                {image.revised_prompt && (
                  <div className="mb-4">
                    <p className="text-white/80 text-sm mb-1">
                      <span className="font-medium">Revised Prompt:</span>
                    </p>
                    <p className="text-white text-sm italic">
                      {image.revised_prompt}
                    </p>
                  </div>
                )}
                <div className="relative w-full rounded-lg overflow-hidden bg-black/20 flex items-center justify-center min-h-[400px]">
                  <Image
                    src={image.url}
                    alt={`Generated image ${index + 1}`}
                    width={1024}
                    height={1024}
                    className="max-w-full max-h-[600px] object-contain"
                    unoptimized
                  />
                </div>
                <div className="mt-4 flex gap-2">
                  <a
                    href={image.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 bg-blue-500 text-white text-center py-2 px-4 rounded-lg hover:bg-blue-600 transition-colors"
                  >
                    Open Full Size
                  </a>
                  <button
                    onClick={() => {
                      const link = document.createElement('a');
                      link.href = image.url;
                      link.download = `generated-image-${Date.now()}.png`;
                      link.click();
                    }}
                    className="flex-1 bg-green-500 text-white py-2 px-4 rounded-lg hover:bg-green-600 transition-colors"
                  >
                    Download
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

