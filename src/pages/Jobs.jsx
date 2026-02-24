import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Briefcase, MapPin, Clock, DollarSign, Calendar, Plus, Building2, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getCities } from '@/components/utils/locationData';
import SEOHead from '@/components/seo/SEOHead';
import SearchBar from '@/components/ads/SearchBar';
import { formatDistanceToNow } from 'date-fns';

// Quick filter cards for job types
const JOB_QUICK_FILTERS = [
  { label: 'Full-time', value: 'full-time', icon: '💼' },
  { label: 'Part-time', value: 'part-time', icon: '⏰' },
  { label: 'Contract', value: 'contract', icon: '📝' },
  { label: 'Internship', value: 'internship', icon: '🎓' },
  { label: 'Freelance', value: 'freelance', icon: '💻' }
];

const formatSalary = (min, max) => {
  if (!min && !max) return 'Salary not specified';
  if (!max) return `${min?.toLocaleString()} CFA+`;
  if (!min) return `Up to ${max?.toLocaleString()} CFA`;
  return `${min?.toLocaleString()} - ${max?.toLocaleString()} CFA`;
};

export default function Jobs() {
  const [filters, setFilters] = useState({
    jobType: '',
    city: '',
    minSalary: '',
    experience: '',
    keyword: ''
  });

  const cities = getCities();

  const { data: jobs = [], isLoading, isFetching } = useQuery({
    queryKey: ['jobs', filters],
    queryFn: async () => {
      const ads = await base44.entities.Ad.filter({ category: 'jobs', status: 'active' }, '-created_date', 1000);
      
      const filtered = ads.filter(ad => {
        if (filters.jobType && ad.job_type !== filters.jobType) return false;
        if (filters.city && ad.city !== filters.city) return false;
        if (filters.minSalary && (!ad.job_salary_min || ad.job_salary_min < parseFloat(filters.minSalary))) return false;
        if (filters.experience && ad.job_experience_required?.toLowerCase() !== filters.experience.toLowerCase()) return false;
        if (filters.keyword && !ad.title.toLowerCase().includes(filters.keyword.toLowerCase()) && 
            !ad.description.toLowerCase().includes(filters.keyword.toLowerCase())) return false;
        return true;
      });

      // Track jobs category browsing
      base44.analytics.track({
        eventName: 'category_browse',
        properties: {
          category: 'jobs',
          has_filters: Object.values(filters).some(v => v),
          job_type: filters.jobType || null,
          city: filters.city || null,
          experience: filters.experience || null,
          has_keyword: !!filters.keyword,
          results_count: filtered.length
        }
      });

      return filtered;
    }
  });

  return (
    <div className="min-h-screen bg-slate-50">
      <SEOHead
        title="Jobs & Employment Opportunities in Cameroon | FindAm"
        description="Find job openings in Cameroon - full-time, part-time, internships, and freelance opportunities across all industries and cities."
        keywords="jobs Cameroon, employment, careers, job vacancies, Douala jobs, Yaounde jobs, internships, work opportunities"
      />

      {/* Hero Section */}
      <div className="bg-gradient-to-br from-purple-600 to-purple-700 text-white py-12">
        <div className="max-w-7xl mx-auto px-4">
          <h1 className="text-3xl md:text-4xl font-bold mb-3">💼 Jobs in Cameroon</h1>
          <p className="text-purple-100 text-lg mb-4">Find your next career opportunity</p>
          <div className="mb-6">
            <SearchBar variant="compact" sector="job" />
          </div>
          <div className="mt-6">
            <Link to={createPageUrl('PostAd') + '?category=jobs'}>
              <Button size="lg" className="bg-white text-purple-600 hover:bg-purple-50">
                <Plus className="w-5 h-5 mr-2" />
                Post Job Opening
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Quick Filter Cards */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">Quick Filters</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {JOB_QUICK_FILTERS.map(filter => (
              <button
                key={filter.value}
                onClick={() => setFilters({ ...filters, jobType: filters.jobType === filter.value ? '' : filter.value })}
                className={`p-3 rounded-xl transition-all text-center font-medium text-sm ${
                  filters.jobType === filter.value
                    ? 'bg-purple-600 text-white shadow-lg'
                    : 'bg-white border border-slate-200 text-slate-700 hover:border-purple-300 hover:bg-purple-50'
                }`}
              >
                <span className="text-lg block mb-1">{filter.icon}</span>
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid lg:grid-cols-4 gap-8">
          {/* Filters Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 sticky top-4">
              <h3 className="font-semibold text-slate-800 mb-4">Filter Jobs</h3>
              
              <div className="space-y-4">
                <div>
                  <Label>Search Keyword</Label>
                  <Input
                    type="text"
                    placeholder="Job title, company..."
                    value={filters.keyword}
                    onChange={(e) => setFilters({...filters, keyword: e.target.value})}
                    className="mt-2"
                  />
                </div>

                <div>
                  <Label>Job Type</Label>
                  <Select value={filters.jobType} onValueChange={(v) => setFilters({...filters, jobType: v})}>
                    <SelectTrigger className="mt-2">
                      <SelectValue placeholder="All types" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={null}>All types</SelectItem>
                      <SelectItem value="full-time">Full-time</SelectItem>
                      <SelectItem value="part-time">Part-time</SelectItem>
                      <SelectItem value="contract">Contract</SelectItem>
                      <SelectItem value="internship">Internship</SelectItem>
                      <SelectItem value="freelance">Freelance</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>City</Label>
                  <Select value={filters.city} onValueChange={(v) => setFilters({...filters, city: v})}>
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
                  <Label>Experience Level</Label>
                  <Select value={filters.experience} onValueChange={(v) => setFilters({...filters, experience: v})}>
                    <SelectTrigger className="mt-2">
                      <SelectValue placeholder="Any level" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={null}>Any level</SelectItem>
                      <SelectItem value="entry">Entry Level</SelectItem>
                      <SelectItem value="mid">Mid Level</SelectItem>
                      <SelectItem value="senior">Senior Level</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Min Salary (CFA)</Label>
                  <Input
                    type="number"
                    placeholder="Minimum salary"
                    value={filters.minSalary}
                    onChange={(e) => setFilters({...filters, minSalary: e.target.value})}
                    className="mt-2"
                  />
                </div>

                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => setFilters({
                    jobType: '',
                    city: '',
                    minSalary: '',
                    experience: '',
                    keyword: ''
                  })}
                >
                  Reset Filters
                </Button>
              </div>
            </div>
          </div>

          {/* Job Listings */}
          <div className="lg:col-span-3">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-slate-800">
                {jobs.length} {jobs.length === 1 ? 'Job' : 'Jobs'} Found
              </h2>
            </div>

            {(isLoading || isFetching) ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 animate-pulse">
                    <div className="h-5 bg-slate-200 rounded w-2/3 mb-3" />
                    <div className="h-4 bg-slate-200 rounded w-1/2 mb-4" />
                    <div className="flex gap-4">
                      <div className="h-3 bg-slate-200 rounded w-20" />
                      <div className="h-3 bg-slate-200 rounded w-24" />
                    </div>
                  </div>
                ))}
              </div>
            ) : jobs.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 text-center border border-slate-100">
                <Briefcase className="w-16 h-16 mx-auto mb-4 text-slate-300" />
                <h3 className="text-lg font-semibold text-slate-800 mb-2">No jobs found</h3>
                <p className="text-slate-600 mb-6">Try adjusting your filters or search terms</p>
                <Link to={createPageUrl('PostAd') + '?category=jobs'}>
                  <Button>Post Job Opening</Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {jobs.map(job => (
                  <Link key={job.id} to={createPageUrl('AdDetails') + `?id=${job.id}`}>
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 hover:shadow-lg transition-all group">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <h3 className="text-xl font-semibold text-slate-800 mb-2 group-hover:text-purple-600 transition-colors">
                            {job.title}
                          </h3>
                          <div className="flex items-center gap-2 text-slate-600 mb-3">
                            <Building2 className="w-4 h-4" />
                            <span className="font-medium">{job.seller_name}</span>
                          </div>
                        </div>
                        {job.is_featured && (
                          <Badge className="bg-orange-500">Featured</Badge>
                        )}
                      </div>

                      <p className="text-slate-600 mb-4 line-clamp-2">{job.description}</p>

                      <div className="flex flex-wrap gap-4 text-sm text-slate-600 mb-4">
                        {job.job_type && (
                          <div className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            <span className="capitalize">{job.job_type.replace('-', ' ')}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-1">
                          <MapPin className="w-4 h-4" />
                          {job.city}
                        </div>
                        {(job.job_salary_min || job.job_salary_max) && (
                          <div className="flex items-center gap-1">
                            <DollarSign className="w-4 h-4" />
                            {formatSalary(job.job_salary_min, job.job_salary_max)}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex flex-wrap gap-2">
                          {job.job_experience_required && (
                            <Badge variant="secondary" className="text-xs capitalize">{job.job_experience_required}</Badge>
                          )}
                          {job.job_deadline && new Date(job.job_deadline) > new Date() && (
                            <Badge variant="secondary" className="text-xs">
                              <Calendar className="w-3 h-3 mr-1" />
                              Deadline: {new Date(job.job_deadline).toLocaleDateString()}
                            </Badge>
                          )}
                        </div>
                        <span className="text-xs text-slate-500">
                          {formatDistanceToNow(new Date(job.created_date), { addSuffix: true })}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}