import { toApiError } from 'utils/response';

import { RUN_ROUTES } from './routes';
import { runStatusSchema } from './schemas';

export const RUNS_PAGE_SIZE = 50;
export const TOKEN_USAGE_DAYS = 7;
export const RETRY_DELAY_MINUTES = 5;
export const MAX_RETRIES = 10;
// 20 runs of the default 55 minutes, one after another, take most of a day.
export const MAX_RUNS = 20;
export const METRIC_NAME_PATTERN = /^[A-Za-z][A-Za-z0-9_]*$/;
export const MAX_METRICS = 12;
export const RUN_NOT_FOUND_ERROR = toApiError(404, 'Run not found');
export const RUNS_CURSOR_ERROR = toApiError(
  400,
  `cursor must be one that ${RUN_ROUTES.getRunsPage.path} returned`,
);
export const RUNS_FLOW_RUN_ERROR = toApiError(400, 'flowRun must be <routine>/<run id>');

export const RUNS_STATUS_ERROR = toApiError(
  400,
  `status must be one of ${runStatusSchema.options.join(', ')}`,
);

export const RUN_ID_WORDS: readonly string[] = `
acorn alpaca anchor anvil apple apricot apron atlas attic aurora avocado
badge badger bagel balloon bamboo banana banjo banner barge barn barrel basket battery beam beetle
bellows bench birch bison blanket blaze bobbin boiler bottle bracket brass breeze brick bridge
bronze brook broom brush bucket buffalo bugle bulb bunny butter button
cabbage cabin cable cactus camel camera candle candy canoe canyon carpet cashew celery cement
chain chair cheese cherry chimney chisel chrome clamp clay cliff clock cloud clove cobalt cobra
cocoa coconut coffee comet compass condor cookie copper cork corn crane crate crayon cricket
crowbar crown cupcake cyclone
daisy delta desk dice dill dolphin domino dowel drill drum duck dune dynamo
eagle easel echo elk ember emu engine
falcon fence fern ferret fig finch flag flame fog forge fork fox frog frost fudge funnel furnace
garden garlic gasket gate gazelle gear gecko ginger girder glacier globe glove goat goggles gold
goose granola grape gravel guava guitar
hacksaw hammer hammock hamster harp hatchet hawk helmet hen heron hill hinge hippo honey hook
hopper hornet
iceberg icicle igloo iguana ingot iron ivy
jacket jaguar jam jar jigsaw
kale kayak kazoo kettle kite kitten kiwi koala
ladder ladle lagoon lake lamp lantern lark lathe lava lemon lemur lever lily lime lion lizard
lobster loom lotus lumber
magnet magpie mallet mango map maple marble marker meadow melon meteor minnow mint mitten mole
moon mop mortar moss moth motor muffin mug mule
needle newt noodle nutmeg
oak oats ocean octopus olive onion orange orbit orca ostrich otter oven owl oyster
pancake panda panther papaya parcel parrot pasta peach pebble pelican pencil penguin pepper piano
pickle pillow pine piston pizza planet plank pliers pocket pond pony popcorn possum potato pretzel
puffin pulley pumpkin puppy puzzle python
quail quilt quince
rabbit radio radish raft raisin rake raven reef rhino rivet robin robot rocket ruler
sand sandal sander scarf shark sheep shelf shell shield shovel shrimp silo silver sled sleet sloth
snail snow socket sofa soup spanner sparrow spider spinach spindle spool spoon spring squash squid
stamp stencil stone stork storm summit sunbeam sushi swan sweater
table taco teapot tent thimble thread thunder ticket tiger tile toast toaster toffee tomato tongs
toolbox torch towel tower tractor train tram trolley trophy trout trowel trumpet tuba tulip tuna
tundra turbine turnip turtle
valley valve vanilla violin
waffle wagon walnut walrus washer weasel welder wheel whisk willow winch window wire wolf wrench
yak
zebra zinc zipper
`
  .trim()
  .split(/\s+/);
