import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import {
  ActionRow,
  Card,
  FactsRow,
  FindBar,
  FloatingPillButton,
  MonthGrid,
  ReceiptRow,
  TimelineDivider,
  TimelineStatus,
  type MonthGridDay,
} from "../src/index";

const meta = { title: "Shared/Timeline" } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const column = "grid w-full max-w-[720px] gap-7";
const noop = () => undefined;

export const Dividers: Story = {
  render: () => (
    <div className={column}>
      <TimelineDivider variant="week" label="Week 2 · 7–13 Dec" detail="Fictional Gran Fondo" />
      <TimelineDivider variant="week" label="30 Nov – 6 Dec" detail="No Plan" />
      <TimelineDivider variant="day" label="Today · Thu 10 Dec" />
      <TimelineDivider variant="day" label="Mon 30 Dec 1997" />
    </div>
  ),
};

export const Status: Story = {
  render: () => (
    <div className={column}>
      <TimelineStatus state={{ kind: "loading", label: "Loading earlier messages…" }} />
      <TimelineStatus
        state={{
          kind: "failed",
          label: "Couldn’t load earlier messages.",
          retryLabel: "Try again",
          onRetry: noop,
        }}
      />
      <TimelineStatus
        state={{
          kind: "start",
          title: "Start of your conversation with your coach",
          date: "18 Nov 1998",
        }}
      />
    </div>
  ),
};

export const JumpAndReceipts: Story = {
  render: () => (
    <div className={column}>
      <div className="flex justify-center">
        <FloatingPillButton onClick={noop}>Jump to latest</FloatingPillButton>
      </div>
      <ReceiptRow>Approved · Saturday’s long ride is 2 h 0 min</ReceiptRow>
      <ReceiptRow>Riding as planned · Long ride, 1 h 40 min</ReceiptRow>
      <ReceiptRow tone="neutral">Not applied · Saturday’s long ride stays 1 h 40 min</ReceiptRow>
    </div>
  ),
};

function FindBarExample() {
  const [value, setValue] = useState("long ride");
  const [match, setMatch] = useState(2);
  const total = value.trim() === "" ? 0 : 9;
  const step = (by: number) => setMatch((current) => ((current - 1 + by + total) % total) + 1);
  return (
    <div className="w-full">
      <FindBar
        label="Search your conversation"
        value={value}
        onValueChange={setValue}
        placeholder="Search"
        count={total === 0 ? "" : `${match} of ${total}`}
        previousLabel="Previous match"
        nextLabel="Next match"
        onPrevious={() => step(-1)}
        onNext={() => step(1)}
        navigationDisabled={total === 0}
        doneLabel="Done"
        onDone={noop}
      />
    </div>
  );
}

export const Find: Story = { render: () => <FindBarExample /> };

const december: readonly MonthGridDay[] = Array.from({ length: 31 }, (_, index) => {
  const day = index + 1;
  const marked = [1, 2, 3, 4, 6, 8, 9, 10].includes(day);
  return {
    key: `1998-12-${String(day).padStart(2, "0")}`,
    label: String(day),
    accessibleLabel: `${day} December${marked ? ", has messages" : ""}${day === 10 ? ", today" : ""}`,
    marked,
    disabled: day > 10,
  };
});

function MonthGridExample() {
  const [selected, setSelected] = useState("1998-12-03");
  return (
    <div className="w-74 rounded-card border border-line bg-surface p-3 shadow-elev-3">
      <MonthGrid
        title="December 1998"
        weekdays={["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]}
        leadingDays={1}
        days={december}
        selectedKey={selected}
        todayKey="1998-12-10"
        onSelect={setSelected}
        previousLabel="Previous month"
        nextLabel="Next month"
        onPrevious={noop}
        footer="A dot marks a day with messages."
      />
    </div>
  );
}

export const JumpToDate: Story = { render: () => <MonthGridExample /> };

const cardClasses = "gap-2.5 border-line-2 p-5";

export const CardRows: Story = {
  render: () => (
    <div className={column}>
      <Card className={cardClasses}>
        <p className="m-0 text-xs font-semibold tracking-wide text-ink-2 uppercase">
          Morning check · 07:00
        </p>
        <h3 className="m-0 text-base font-semibold">Long ride today: 1 h 40 min</h3>
        <FactsRow
          aria-label="This morning"
          facts={[
            { id: "hrv", label: "HRV", value: "58 ms · −12%" },
            { id: "sleep", label: "Sleep", value: "5 h 40 min" },
            { id: "form", label: "Form", value: "−11" },
            { id: "hr", label: "Resting HR", value: "49 bpm" },
          ]}
        />
        <p className="m-0">Ride it as planned, all in Zone 2.</p>
        <ActionRow
          actions={[
            { id: "plan", label: "Ride as planned", emphasis: "primary", onClick: noop },
            { id: "easier", label: "Make it easier", onClick: noop },
          ]}
        />
      </Card>
      <Card className={cardClasses}>
        <p className="m-0 text-xs font-semibold tracking-wide text-ink-2 uppercase">
          Morning check · 07:00
        </p>
        <h3 className="m-0 text-base font-semibold">Long ride today: 1 h 40 min</h3>
        <FactsRow
          aria-label="This morning"
          facts={[
            { id: "hrv", label: "HRV" },
            { id: "sleep", label: "Sleep", value: "7 h 10 min" },
            { id: "form", label: "Form", value: "−6" },
            { id: "hr", label: "Resting HR", value: "47 bpm" },
          ]}
        />
        <p className="m-0">Here’s how you look this morning.</p>
        <ActionRow
          actions={[
            { id: "sign-in", label: "Sign in again", emphasis: "primary", onClick: noop },
            { id: "later", label: "Not now", onClick: noop, disabled: true },
          ]}
        />
      </Card>
    </div>
  ),
};
