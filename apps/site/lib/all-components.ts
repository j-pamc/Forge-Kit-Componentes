/**
 * Compatibility shim: the site no longer looks components up in one namespace
 * import (that forced every page to ship the whole library). Import
 * `componentLoaders` or `useLazyComponent` from `./component-loaders` instead.
 */
export { componentLoaders, useLazyComponent } from './component-loaders';
export type { ComponentLoader, ExampleComponent } from './component-loaders';
