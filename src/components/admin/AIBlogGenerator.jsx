import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { getCities } from '@/components/utils/locationData';

export default function AIBlogGenerator() {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    topic: '',
    city: '',
    category: 'tips'
  });
  const [generatedPost, setGeneratedPost] = useState(null);

  const cities = getCities();

  const generateMutation = useMutation({
    mutationFn: async ({ topic, city, category }) => {
      const prompt = `Write a helpful blog post for FindAm classifieds platform about "${topic}" ${city ? `specifically for ${city}, Cameroon` : 'for Cameroon'}. 

The post should be practical, locally relevant, and help users buy/sell safely.

Format the response as JSON with these fields:
- title: Catchy title
- excerpt: 2-sentence summary
- content: Full article in markdown format (use ## for headings, bullet points, etc.)

Keep it concise (300-500 words), actionable, and specific to the local context.`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            excerpt: { type: 'string' },
            content: { type: 'string' }
          }
        }
      });

      const slug = response.title.toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

      return { ...response, city, category, slug };
    },
    onSuccess: (data) => {
      setGeneratedPost(data);
      toast.success('Blog post generated!');
    },
    onError: () => {
      toast.error('Failed to generate post');
    }
  });

  const publishMutation = useMutation({
    mutationFn: async () => {
      return base44.entities.BlogPost.create({
        title: generatedPost.title,
        slug: generatedPost.slug,
        excerpt: generatedPost.excerpt,
        content: generatedPost.content,
        city: generatedPost.city,
        category: generatedPost.category,
        author_name: 'FindAm Team',
        status: 'published',
        published: true,
        read_time: Math.ceil(generatedPost.content.split(' ').length / 200)
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['blog-posts'] });
      toast.success('Post published!');
      setGeneratedPost(null);
      setFormData({ topic: '', city: '', category: 'tips' });
    },
    onError: () => {
      toast.error('Failed to publish post');
    }
  });

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
      <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
        <Sparkles className="w-5 h-5 text-purple-600" />
        AI Blog Generator
      </h3>

      {!generatedPost ? (
        <div className="space-y-4">
          <div>
            <Label htmlFor="topic">Topic / Question</Label>
            <Input
              id="topic"
              placeholder="e.g., How to find affordable housing in..."
              value={formData.topic}
              onChange={(e) => setFormData({ ...formData, topic: e.target.value })}
              className="mt-2"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>City (Optional)</Label>
              <Select value={formData.city} onValueChange={(v) => setFormData({ ...formData, city: v })}>
                <SelectTrigger className="mt-2">
                  <SelectValue placeholder="All Cameroon" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={null}>All Cameroon</SelectItem>
                  {cities.map(city => (
                    <SelectItem key={city} value={city}>{city}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Category</Label>
              <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                <SelectTrigger className="mt-2">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="tips">Tips</SelectItem>
                  <SelectItem value="guides">Guides</SelectItem>
                  <SelectItem value="safety">Safety</SelectItem>
                  <SelectItem value="news">News</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button
            onClick={() => generateMutation.mutate(formData)}
            disabled={!formData.topic || generateMutation.isPending}
            className="w-full bg-purple-600 hover:bg-purple-700"
          >
            {generateMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                Generate Post
              </>
            )}
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <Label>Generated Title</Label>
            <Input value={generatedPost.title} readOnly className="mt-2" />
          </div>

          <div>
            <Label>Excerpt</Label>
            <Textarea value={generatedPost.excerpt} readOnly className="mt-2" rows={2} />
          </div>

          <div>
            <Label>Content Preview</Label>
            <Textarea value={generatedPost.content} readOnly className="mt-2 h-64 font-mono text-xs" />
          </div>

          <div className="flex gap-3">
            <Button
              onClick={() => publishMutation.mutate()}
              disabled={publishMutation.isPending}
              className="flex-1 bg-emerald-600 hover:bg-emerald-700"
            >
              {publishMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Publishing...
                </>
              ) : (
                'Publish Post'
              )}
            </Button>
            <Button
              variant="outline"
              onClick={() => setGeneratedPost(null)}
              disabled={publishMutation.isPending}
            >
              Discard
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}