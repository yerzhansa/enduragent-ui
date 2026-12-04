import type { Meta, StoryObj } from "@storybook/react-vite";
import { InfoTooltip } from "../src/index";

const meta = { title: "Shared/Info Tooltip" } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {
  render: () => (
    <p className="mt-24 flex items-center gap-1 text-sm text-ink-2">
      Weekly load uses your recent rides.
      <InfoTooltip label="About weekly load" title="How weekly load works">
        Each ride adds load from its duration and intensity. Easy rides add less than hard ones.
      </InfoTooltip>
    </p>
  ),
};
export const LinkTrigger: Story = {
  render: () => (
    <InfoTooltip
      label="About hidden rides"
      title="3 rides hidden"
      trigger={
        <a
          href="#hidden-rides"
          aria-label="3 hidden. How to fix this"
          className="mt-24 flex items-center gap-1 text-xs no-underline"
        />
      }
      triggerContent={
        <>
          <span className="text-warn">3 hidden</span>
          <span className="text-brand">How to fix this</span>
        </>
      }
    >
      <div className="grid gap-1.5">
        <p className="m-0">These rides came from a source that does not share its data.</p>
        <a className="font-medium text-brand" href="#help">
          How to get those rides
        </a>
      </div>
    </InfoTooltip>
  ),
};
