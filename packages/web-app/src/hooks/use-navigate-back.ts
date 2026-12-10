import { useLocation, useNavigate } from 'react-router';

export function useNavigateBack(fallback: string): () => void {
  const navigate = useNavigate();
  const location = useLocation();
  return () => {
    if (location.key === 'default') void navigate(fallback);
    else void navigate(-1);
  };
}
