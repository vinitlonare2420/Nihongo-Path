import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getButtonClasses } from '@/components/ui/buttonStyles';
import { EmptyState } from '@/components/ui/EmptyState';

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl py-8">
      <EmptyState
        icon={Compass}
        title="Page not found"
        headingLevel="h1"
        description="That route does not exist in Nihongo Path. Return to the Home dashboard to continue studying."
        action={
          <Link to="/" className={getButtonClasses('primary', 'md')}>
            <span>Back to Home</span>
          </Link>
        }
      />
    </div>
  );
}
