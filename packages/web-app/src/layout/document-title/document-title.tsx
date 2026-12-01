const APP_NAME = 'Kombinat';

interface DocumentTitleProps {
  title: string;
}

export function DocumentTitle({ title }: DocumentTitleProps) {
  return <title>{title ? `${title} · ${APP_NAME}` : APP_NAME}</title>;
}
