import * as React from 'react';
import { cn, tv } from '../utils';
import { SlidingPill } from '../sliding-pill';
import { Tabs as TabsPrimitive } from 'radix-ui';

const TabsValueContext = React.createContext<string | undefined>(undefined);

interface TabsProps extends React.ComponentProps<typeof TabsPrimitive.Root> {}

function Tabs({ className, orientation = 'horizontal', ...props }: TabsProps) {
  const [uncontrolledValue, setUncontrolledValue] = React.useState(props.defaultValue);
  return (
    <TabsValueContext value={props.value ?? uncontrolledValue}>
      <TabsPrimitive.Root
        data-slot="tabs"
        data-orientation={orientation}
        orientation={orientation}
        className={cn('group/tabs flex gap-3 data-[orientation=horizontal]:flex-col', className)}
        {...props}
        onValueChange={value => {
          setUncontrolledValue(value);
          props.onValueChange?.(value);
        }}
      />
    </TabsValueContext>
  );
}

interface TabsListProps extends React.ComponentProps<typeof TabsPrimitive.List> {}

function TabsList({ className, children, ...props }: TabsListProps) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn(
        'group/tabs-list relative inline-flex items-center gap-1 group-data-[orientation=vertical]/tabs:h-fit group-data-[orientation=vertical]/tabs:flex-col',
        className,
      )}
      {...props}
    >
      <SlidingPill activeSelector="[data-state=active]" shape="square" />
      {children}
    </TabsPrimitive.List>
  );
}

interface TabsTriggerProps extends React.ComponentProps<typeof TabsPrimitive.Trigger> {}

function TabsTrigger({ className, ...props }: TabsTriggerProps) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "relative inline-flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-nav font-medium whitespace-nowrap text-fg-muted transition-colors hover:text-fg focus-visible:text-fg disabled:pointer-events-none disabled:opacity-40 data-[state=active]:text-fg forced-colors:underline-offset-4 forced-colors:data-[state=active]:underline [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-']):not([class*='icon-'])]:icon-sm",
        className,
      )}
      {...props}
    />
  );
}

const tabsContentVariants = tv({
  base: 'flex-1 duration-md data-[state=active]:animate-in data-[state=active]:fade-in',
  variants: {
    isKeptMounted: {
      true: 'data-[state=inactive]:hidden',
      false: '',
    },
  },
});

interface TabsContentProps extends React.ComponentProps<typeof TabsPrimitive.Content> {
  isKeptMounted?: boolean;
  isPrerendered?: boolean;
}

interface MountedChildrenOptions {
  isKeptMounted: boolean;
  hasOpened: boolean;
  isSelected: boolean;
  children: React.ReactNode;
}

function getMountedChildren({
  isKeptMounted,
  hasOpened,
  isSelected,
  children,
}: MountedChildrenOptions): React.ReactNode {
  return isKeptMounted
    ? hasOpened && (
        <React.Activity mode={isSelected ? 'visible' : 'hidden'}>{children}</React.Activity>
      )
    : isSelected && children;
}

function TabsContent({
  className,
  isKeptMounted = false,
  isPrerendered = false,
  children,
  ...props
}: TabsContentProps) {
  const isSelected = React.use(TabsValueContext) === props.value;
  const [hasOpened, setHasOpened] = React.useState(isSelected || isPrerendered);
  if (isSelected && !hasOpened) setHasOpened(true);
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={tabsContentVariants({ isKeptMounted, className })}
      forceMount
      hidden={!isKeptMounted && !isSelected}
      {...props}
    >
      {getMountedChildren({ isKeptMounted, hasOpened, isSelected, children })}
    </TabsPrimitive.Content>
  );
}

export { Tabs as Root, TabsList as List, TabsTrigger as Trigger, TabsContent as Content };
