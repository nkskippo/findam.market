import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { AlertCircle, CheckCircle2, Play, Settings } from 'lucide-react';
import { toast } from 'sonner';

export default function MigrationManager() {
  const [isRunning, setIsRunning] = useState(false);
  const [isDryRun, setIsDryRun] = useState(true);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);

  const handleRunMigration = async () => {
    try {
      setIsRunning(true);
      setError(null);
      setResults(null);

      const response = await base44.functions.invoke('migratePostCategories', {
        dry_run: isDryRun
      });

      if (response.data.success) {
        setResults(response.data);
        const message = isDryRun 
          ? `Dry run: Would update ${response.data.stats.updated} posts`
          : `Successfully updated ${response.data.stats.successfully_updated} posts`;
        toast.success(message);
      } else {
        setError(response.data.error);
        toast.error('Migration failed: ' + response.data.error);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.message;
      setError(errorMsg);
      toast.error('Migration error: ' + errorMsg);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
        <h3 className="font-semibold text-blue-900 mb-4 flex items-center gap-2">
          <Settings className="w-5 h-5" />
          Post Category Migration
        </h3>
        <p className="text-sm text-blue-800 mb-4">
          Automatically categorize all existing posts into the new category structure (BUY/RENT/SERVICES/JOBS/KIDS).
        </p>

        <div className="space-y-4">
          {/* Dry Run Toggle */}
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isDryRun}
                onChange={(e) => setIsDryRun(e.target.checked)}
                disabled={isRunning}
                className="w-4 h-4"
              />
              <span className="text-sm font-medium text-slate-700">
                Dry Run (Preview changes without applying)
              </span>
            </label>
          </div>

          {/* Run Button */}
          <Button
            onClick={handleRunMigration}
            disabled={isRunning}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            <Play className="w-4 h-4 mr-2" />
            {isRunning ? 'Running...' : isDryRun ? 'Run Dry Run' : 'Run Migration'}
          </Button>

          {isDryRun && (
            <p className="text-xs text-slate-500">
              Dry run will show what changes would be made without actually updating posts.
            </p>
          )}
        </div>
      </div>

      {/* Results */}
      {results && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-6">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-1" />
            <div className="flex-1">
              <h4 className="font-semibold text-green-900 mb-3">
                {results.dry_run ? 'Dry Run Results' : 'Migration Complete'}
              </h4>

              <div className="space-y-3 text-sm text-green-800">
                <p>
                  <span className="font-medium">Posts Processed:</span> {results.stats.total}
                </p>
                <p>
                  <span className="font-medium">Posts to Update:</span> {results.stats.updated}
                </p>
                {results.stats.successfully_updated && (
                  <p>
                    <span className="font-medium">Successfully Updated:</span> {results.stats.successfully_updated}
                  </p>
                )}
                <p>
                  <span className="font-medium">Already Categorized:</span> {results.stats.skipped}
                </p>

                {/* Category Distribution */}
                <div className="mt-4 pt-4 border-t border-green-300">
                  <p className="font-medium mb-2">Distribution by Category:</p>
                  <div className="space-y-1">
                    {Object.entries(results.stats.by_category).map(([category, count]) => (
                      <p key={category} className="text-sm">
                        {category}: <span className="font-semibold">{count}</span>
                      </p>
                    ))}
                  </div>
                </div>

                {/* Pattern Matches */}
                <div className="mt-4 pt-4 border-t border-green-300">
                  <p className="font-medium mb-2">Matched Patterns:</p>
                  <div className="space-y-1">
                    {Object.entries(results.stats.by_pattern).map(([pattern, count]) => (
                      <p key={pattern} className="text-sm">
                        {pattern}: <span className="font-semibold">{count}</span>
                      </p>
                    ))}
                  </div>
                </div>

                {/* Errors */}
                {results.stats.errors && results.stats.errors.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-yellow-300 bg-yellow-50 rounded p-3">
                    <p className="font-medium text-yellow-900 mb-2">
                      Errors ({results.stats.errors.length}):
                    </p>
                    <div className="space-y-1">
                      {results.stats.errors.slice(0, 5).map((err, idx) => (
                        <p key={idx} className="text-xs text-yellow-800">
                          {err.post_id}: {err.error}
                        </p>
                      ))}
                      {results.stats.errors.length > 5 && (
                        <p className="text-xs text-yellow-800 italic">
                          +{results.stats.errors.length - 5} more errors
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {!results.dry_run && (
                <Button
                  onClick={() => window.location.reload()}
                  className="mt-4 bg-emerald-600 hover:bg-emerald-700"
                >
                  Refresh & Verify
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-1" />
            <div>
              <h4 className="font-semibold text-red-900">Migration Error</h4>
              <p className="text-sm text-red-800 mt-1">{error}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}