import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle, Clock, XCircle, Flag, MessageSquare } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { formatDistanceToNow } from 'date-fns';

export default function MyReports() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const u = await base44.auth.me();
      setUser(u);
    } catch (e) {
      base44.auth.redirectToLogin(window.location.href);
    }
  };

  const { data: reports = [], isLoading } = useQuery({
    queryKey: ['my-reports', user?.id],
    queryFn: async () => {
      const adReports = await base44.entities.Report.filter({ reporter_id: user.id }, '-created_date');
      const userReports = await base44.entities.UserReport.filter({ reporter_id: user.id }, '-created_date');
      return [...adReports, ...userReports];
    },
    enabled: !!user
  });

  const statusConfig = {
    pending: {
      icon: Clock,
      color: 'text-yellow-600',
      bg: 'bg-yellow-50',
      label: 'Under Review'
    },
    reviewed: {
      icon: MessageSquare,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
      label: 'Reviewed'
    },
    resolved: {
      icon: CheckCircle,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
      label: 'Resolved'
    },
    action_taken: {
      icon: CheckCircle,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
      label: 'Action Taken'
    },
    dismissed: {
      icon: XCircle,
      color: 'text-slate-600',
      bg: 'bg-slate-50',
      label: 'Dismissed'
    }
  };

  if (!user || isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <div className="animate-spin w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full mx-auto" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-800 mb-2">My Reports</h1>
      <p className="text-slate-600 mb-8">
        Track the status of your submitted reports
      </p>

      {reports.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center">
          <Flag className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-800 mb-2">No reports yet</h3>
          <p className="text-slate-500">
            Reports you submit will appear here
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {reports.map((report) => {
            const config = statusConfig[report.status] || statusConfig.pending;
            const Icon = config.icon;
            const isUserReport = !!report.reported_user_id;

            return (
              <div key={report.id} className="bg-white rounded-2xl border border-slate-100 p-6">
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant="secondary" className="capitalize">
                        {report.reason.replace('_', ' ')}
                      </Badge>
                      <Badge className={`${config.bg} ${config.color} border-0`}>
                        <Icon className="w-3 h-3 mr-1" />
                        {config.label}
                      </Badge>
                    </div>
                    <p className="text-sm text-slate-500">
                      {isUserReport ? 'User report' : 'Ad report'} • Submitted {formatDistanceToNow(new Date(report.created_date), { addSuffix: true })}
                    </p>
                  </div>
                </div>

                {report.description && (
                  <div className="bg-slate-50 rounded-lg p-3 mb-4">
                    <p className="text-sm text-slate-600">{report.description}</p>
                  </div>
                )}

                {report.admin_notes && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 mb-4">
                    <div className="flex items-start gap-2">
                      <MessageSquare className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                      <div className="flex-1">
                        <p className="text-xs font-medium text-emerald-800 mb-1">Admin Response</p>
                        <p className="text-sm text-emerald-700">{report.admin_notes}</p>
                        {report.reviewed_at && (
                          <p className="text-xs text-emerald-600 mt-2">
                            {formatDistanceToNow(new Date(report.reviewed_at), { addSuffix: true })}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {report.ad_id && (
                  <button
                    onClick={() => navigate(createPageUrl('AdDetails') + `?id=${report.ad_id}`)}
                    className="text-sm text-emerald-600 hover:underline"
                  >
                    View reported ad →
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}