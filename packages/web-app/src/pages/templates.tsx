import { PageHeader, SectionHeader } from 'design-system';
import { Text, Box, Grid } from 'design-system/primitives';
import { ROUTINE_TEMPLATE_CATEGORIES, ROUTINE_TEMPLATES } from 'domains/template/templates';
import { getTemplateCategoryLabel } from 'domains/template/utils';
import { formatCount } from 'utils/number-format';
import { TemplateCard } from '@web-app/domains/template/components';
import { Breadcrumbs, DocumentTitle } from '@web-app/layout';
import { ROUTINES_PATH } from '@web-app/paths';

export function TemplatesPage() {
  return (
    <Box>
      <DocumentTitle title="Templates" />
      <Breadcrumbs crumbs={[{ label: 'Routines', to: ROUTINES_PATH }, { label: 'Templates' }]} />
      <Box as="header" className="mb-8 space-y-1">
        <PageHeader.Title>Start from a template</PageHeader.Title>
        <Text as="p" variant="body" tone="secondary" className="max-w-3xl">
          Routines that work out of the box. Pick one, give it a name, folder and schedule, choose
          the agent and change the prompt to fit your project, and it lands in your routines folder
          as a markdown file.
        </Text>
      </Box>
      <Box className="space-y-10">
        {ROUTINE_TEMPLATE_CATEGORIES.map(category => {
          const templates = ROUTINE_TEMPLATES.filter(template => template.category === category);
          return (
            <Box as="section" key={category}>
              <SectionHeader.Root
                aside={
                  <SectionHeader.Aside>
                    {formatCount(templates.length, 'template')}
                  </SectionHeader.Aside>
                }
              >
                {getTemplateCategoryLabel(category)}
              </SectionHeader.Root>
              <Grid gap="3" className="sm:grid-cols-2 lg:grid-cols-3">
                {templates.map(template => (
                  <TemplateCard key={template.id} template={template} />
                ))}
              </Grid>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
