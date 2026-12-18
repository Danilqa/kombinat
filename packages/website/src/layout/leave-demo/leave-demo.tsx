import { useEffect } from 'react';

interface LeaveDemoProps {
  href: string;
}

// A navigation of the demo to the home page or the changelog that is not a link click loads the site's page.
export function LeaveDemo({ href }: LeaveDemoProps) {
  useEffect(() => {
    window.location.replace(href);
  }, [href]);
  return null;
}
