import { ArrowLeft, Compass } from 'lucide-react';
import { PageContainer } from '../components/layout/PageContainer';
import { ButtonLink } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';

export function NotFoundPage() {
  return (
    <PageContainer
      title="Page not found"
      description="The route you requested does not exist in VIRELEO Assist."
    >
      <EmptyState
        icon={<Compass className="w-5 h-5" aria-hidden="true" />}
        title="We could not find that page"
        description="Check the URL or return to the Dashboard to browse all VIRELEO Assist workspace features."
        actions={
          <>
            <ButtonLink
              to="/dashboard"
              variant="primary"
              leadingIcon={<ArrowLeft className="w-4 h-4" aria-hidden="true" />}
            >
              Return to Dashboard
            </ButtonLink>
            <ButtonLink to="/" variant="secondary">
              Public Home
            </ButtonLink>
          </>
        }
      />
    </PageContainer>
  );
}
