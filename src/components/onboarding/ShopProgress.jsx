import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { CheckCircle, Circle, Store } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';

export default function ShopProgress({ user }) {
  const shopSteps = [
    {
      id: 'shop_name',
      label: 'Shop Name',
      completed: !!user?.shop_name
    },
    {
      id: 'shop_logo',
      label: 'Shop Logo',
      completed: !!user?.shop_logo
    },
    {
      id: 'shop_description',
      label: 'Description',
      completed: !!user?.shop_description
    },
    {
      id: 'shop_city',
      label: 'Location',
      completed: !!user?.city
    },
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      completed: !!user?.whatsapp
    }
  ];

  const completedCount = shopSteps.filter(s => s.completed).length;
  const progress = (completedCount / shopSteps.length) * 100;

  if (!user?.shop_enabled) {
    return null;
  }

  return (
    <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl border border-emerald-200 p-6">
      <div className="flex items-start gap-3 mb-4">
        <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
          <Store className="w-5 h-5 text-emerald-600" />
        </div>
        <div className="flex-1">
          <h3 className="text-lg font-bold text-emerald-900">Shop Setup Progress</h3>
          <p className="text-sm text-emerald-700">
            {completedCount}/{shopSteps.length} completed
          </p>
        </div>
        <div className="text-right">
          <div className="text-xl font-bold text-emerald-600">{Math.round(progress)}%</div>
        </div>
      </div>

      <Progress value={progress} className="mb-4 bg-emerald-100" />

      <div className="grid grid-cols-2 gap-2 mb-4">
        {shopSteps.map((step) => (
          <div key={step.id} className="flex items-center gap-2 text-sm">
            {step.completed ? (
              <CheckCircle className="w-4 h-4 text-emerald-600" />
            ) : (
              <Circle className="w-4 h-4 text-slate-400" />
            )}
            <span className={step.completed ? 'text-emerald-900' : 'text-slate-600'}>
              {step.label}
            </span>
          </div>
        ))}
      </div>

      {progress < 100 && (
        <Link to={createPageUrl('EditProfile')}>
          <Button className="w-full bg-emerald-600 hover:bg-emerald-700">
            Complete Shop Setup
          </Button>
        </Link>
      )}
    </div>
  );
}