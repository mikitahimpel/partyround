import { Command as CommandPrimitive } from "bits-ui";
import Dialog from "./dialog.svelte";
import Empty from "./empty.svelte";
import Group from "./group.svelte";
import Input from "./input.svelte";
import Item from "./item.svelte";
import List from "./list.svelte";

const Separator = CommandPrimitive.Separator;

export {
  Dialog as CommandDialog,
  Empty as CommandEmpty,
  Group as CommandGroup,
  Input as CommandInput,
  Item as CommandItem,
  List as CommandList,
  Separator as CommandSeparator,
};
