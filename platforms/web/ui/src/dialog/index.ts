import { Dialog as DialogPrimitive } from "bits-ui";
import Content from "./content.svelte";
import Description from "./description.svelte";
import Footer from "./footer.svelte";
import Header from "./header.svelte";
import Title from "./title.svelte";

const Root = DialogPrimitive.Root;
const Trigger = DialogPrimitive.Trigger;
const Close = DialogPrimitive.Close;

export {
  Root,
  Trigger,
  Close,
  Content,
  Header,
  Footer,
  Title,
  Description,
  //
  Root as Dialog,
  Trigger as DialogTrigger,
  Close as DialogClose,
  Content as DialogContent,
  Header as DialogHeader,
  Footer as DialogFooter,
  Title as DialogTitle,
  Description as DialogDescription,
};
