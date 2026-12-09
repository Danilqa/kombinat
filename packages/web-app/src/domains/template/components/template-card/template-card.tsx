import { Link } from 'react-router';
import { Badge } from 'design-system';
import { Text, VStack, Box, HStack } from 'design-system/primitives';
import { getAgentLabel } from 'domains/agent/utils';
import { describeScheduleValue } from 'domains/routine/utils';
import type { RoutineTemplate } from 'domains/template/types';
import { getTemplatePath } from '@web-app/paths';
import { TemplateNeedBadge } from '../template-need-badge';

interface TemplateCardProps {
  template: RoutineTemplate;
}

export function TemplateCard({ template }: TemplateCardProps) {
  return (
    <VStack
      asChild
      radius="xl"
      borderSide="all"
      border="default"
      surface="surface"
      hoverBorder="strong"
      hoverSurface="raised"
      focusBorder="strong"
      gap="4"
      className="group min-w-0 p-5 transition-colors"
    >
      <Link to={getTemplatePath(template.id)}>
        <Box className="space-y-1">
          <Text as="h3" variant="body" weight="medium" tone="fg" className="wrap-anywhere">
            {template.title}
          </Text>
          <Text as="p" variant="body-sm" tone="secondary">
            {template.description}
          </Text>
        </Box>
        <HStack isWrapping align="center" gap="1.5" className="mt-auto">
          <Badge size="small">{getAgentLabel(template.agent)}</Badge>
          <Badge size="small">{describeScheduleValue(template.schedule ?? 'manual')}</Badge>
          {template.needs.map(need => (
            <TemplateNeedBadge key={need} need={need} />
          ))}
        </HStack>
      </Link>
    </VStack>
  );
}
