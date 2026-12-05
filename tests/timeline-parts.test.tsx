import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  ActionRow,
  FactsRow,
  FindBar,
  FloatingPillButton,
  MonthGrid,
  ReceiptRow,
  TimelineDivider,
  TimelineStatus,
  type MonthGridDay,
} from "../src/index";

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

function december(): MonthGridDay[] {
  return Array.from({ length: 31 }, (_, index) => {
    const day = index + 1;
    return {
      key: `1998-12-${String(day).padStart(2, "0")}`,
      label: String(day),
      accessibleLabel: day % 2 === 0 ? `${day} December, has messages` : `${day} December`,
      marked: day % 2 === 0,
      disabled: day > 10,
    };
  });
}

function renderMonth(overrides: Partial<Parameters<typeof MonthGrid>[0]> = {}) {
  const onSelect = vi.fn();
  render(
    <MonthGrid
      title="December 1998"
      weekdays={WEEKDAYS}
      leadingDays={1}
      days={december()}
      selectedKey="1998-12-03"
      todayKey="1998-12-10"
      onSelect={onSelect}
      previousLabel="Previous month"
      nextLabel="Next month"
      onPrevious={vi.fn()}
      footer="A dot marks a day with messages."
      {...overrides}
    />,
  );
  return { onSelect };
}

describe("timeline dividers and rows", () => {
  it("names day and week dividers by their label and shows the week detail", () => {
    render(
      <>
        <TimelineDivider variant="day" label="Thu 3 Dec" />
        <TimelineDivider variant="week" label="Week 2 · 7–13 Dec" detail="Fictional Fondo" />
      </>,
    );
    const [day, week] = screen.getAllByRole("separator");
    expect(day).toHaveAccessibleName("Thu 3 Dec");
    expect(day).toHaveTextContent("Thu 3 Dec");
    expect(week).toHaveAccessibleName("Week 2 · 7–13 Dec");
    expect(week).toHaveTextContent("Fictional Fondo");
  });

  it("keeps one status region while loading turns into a failure with Try again", async () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <TimelineStatus state={{ kind: "loading", label: "Loading earlier messages…" }} />,
    );
    const region = screen.getByRole("status");
    expect(region).toHaveTextContent("Loading earlier messages…");
    rerender(
      <TimelineStatus
        state={{
          kind: "failed",
          label: "Couldn’t load earlier messages.",
          retryLabel: "Try again",
          onRetry,
        }}
      />,
    );
    expect(screen.getByRole("status")).toBe(region);
    await userEvent.click(within(region).getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledOnce();
    rerender(
      <TimelineStatus
        state={{ kind: "start", title: "Start of your conversation", date: "18 Nov 1998" }}
      />,
    );
    expect(screen.getByRole("status")).toBe(region);
    expect(region).toHaveTextContent("Start of your conversation18 Nov 1998");
    expect(within(region).queryByRole("button")).toBeNull();
  });

  it("names the floating pill by its label and runs its action", async () => {
    const onClick = vi.fn();
    render(<FloatingPillButton onClick={onClick}>Jump to latest</FloatingPillButton>);
    const button = screen.getByRole("button", { name: "Jump to latest" });
    expect(button).toHaveAttribute("type", "button");
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("renders a receipt as plain text unless the consumer asks for a live region", () => {
    render(
      <>
        <ReceiptRow>Approved · Saturday stays 2 h</ReceiptRow>
        <ReceiptRow role="status" tone="neutral">
          Not applied
        </ReceiptRow>
      </>,
    );
    expect(screen.getByText("Approved · Saturday stays 2 h")).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent("Not applied");
    expect(screen.getAllByText(/Approved|Not applied/u)).toHaveLength(2);
  });
});

describe("FindBar", () => {
  function renderFind(navigationDisabled = false) {
    const handlers = {
      onValueChange: vi.fn(),
      onPrevious: vi.fn(),
      onNext: vi.fn(),
      onDone: vi.fn(),
    };
    render(
      <FindBar
        label="Search your conversation"
        value="long ride"
        count="2 of 9"
        previousLabel="Previous match"
        nextLabel="Next match"
        doneLabel="Done"
        navigationDisabled={navigationDisabled}
        {...handlers}
      />,
    );
    return handlers;
  }

  it("exposes a search landmark with a named field, an announced counter and named arrows", async () => {
    const handlers = renderFind();
    const bar = screen.getByRole("search");
    const field = within(bar).getByRole("textbox", { name: "Search your conversation" });
    expect(field).toHaveValue("long ride");
    expect(within(bar).getByRole("status")).toHaveTextContent("2 of 9");
    await userEvent.type(field, "s");
    expect(handlers.onValueChange).toHaveBeenLastCalledWith("long rides");
    await userEvent.click(within(bar).getByRole("button", { name: "Previous match" }));
    await userEvent.click(within(bar).getByRole("button", { name: "Next match" }));
    await userEvent.click(within(bar).getByRole("button", { name: "Done" }));
    expect(handlers.onPrevious).toHaveBeenCalledOnce();
    expect(handlers.onNext).toHaveBeenCalledOnce();
    expect(handlers.onDone).toHaveBeenCalledOnce();
  });

  it("steps with Enter and Shift+Enter and closes with Escape", async () => {
    const handlers = renderFind();
    const field = screen.getByRole("textbox");
    field.focus();
    await userEvent.keyboard("{Enter}{Shift>}{Enter}{/Shift}{Escape}");
    expect(handlers.onNext).toHaveBeenCalledOnce();
    expect(handlers.onPrevious).toHaveBeenCalledOnce();
    expect(handlers.onDone).toHaveBeenCalledOnce();
  });

  it("disables both arrows and Enter when there is nothing to step through", async () => {
    const handlers = renderFind(true);
    expect(screen.getByRole("button", { name: "Previous match" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next match" })).toBeDisabled();
    screen.getByRole("textbox").focus();
    await userEvent.keyboard("{Enter}");
    expect(handlers.onNext).not.toHaveBeenCalled();
  });
});

describe("MonthGrid", () => {
  it("is a grid named by its month with labelled day buttons and one tab stop", () => {
    renderMonth();
    const grid = screen.getByRole("grid", { name: "December 1998" });
    expect(
      within(grid)
        .getAllByRole("columnheader")
        .map((cell) => cell.textContent),
    ).toEqual(WEEKDAYS);
    expect(within(grid).getAllByRole("row")).toHaveLength(6);
    const selected = screen.getByRole("button", { name: "3 December" });
    expect(selected.closest('[role="gridcell"]')).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("button", { name: "10 December, has messages" })).toHaveAttribute(
      "aria-current",
      "date",
    );
    const tabStops = within(grid)
      .getAllByRole("button")
      .filter((button) => button.tabIndex === 0);
    expect(tabStops).toEqual([selected]);
    expect(screen.getByText("A dot marks a day with messages.")).toBeVisible();
  });

  it("marks future days aria-disabled and ignores presses on them", async () => {
    const { onSelect } = renderMonth();
    const disabled = screen.getByRole("button", { name: "11 December" });
    expect(disabled).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(disabled);
    expect(onSelect).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "4 December, has messages" }));
    expect(onSelect).toHaveBeenCalledWith("1998-12-04");
  });

  it("moves focus with the arrow keys, Home and End, and stops at the month's edges", async () => {
    renderMonth();
    screen.getByRole("button", { name: "3 December" }).focus();
    const focused = () => document.activeElement?.getAttribute("aria-label");
    await userEvent.keyboard("{ArrowRight}");
    expect(focused()).toBe("4 December, has messages");
    await userEvent.keyboard("{ArrowDown}");
    expect(focused()).toBe("11 December");
    await userEvent.keyboard("{ArrowUp}{ArrowUp}");
    expect(focused()).toBe("1 December");
    await userEvent.keyboard("{ArrowLeft}");
    expect(focused()).toBe("1 December");
    await userEvent.keyboard("{End}");
    expect(focused()).toBe("6 December, has messages");
    await userEvent.keyboard("{Home}");
    expect(focused()).toBe("1 December");
    expect(document.activeElement).toHaveAttribute("tabindex", "0");
  });

  it("disables month steps the consumer does not offer", async () => {
    const onPrevious = vi.fn();
    renderMonth({ onPrevious, onNext: undefined });
    expect(screen.getByRole("button", { name: "Next month" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Previous month" }));
    expect(onPrevious).toHaveBeenCalledOnce();
  });
});

describe("card rows", () => {
  it("drops a fact whose value is missing and keeps zero values", () => {
    render(
      <FactsRow
        aria-label="This morning"
        facts={[
          { id: "hrv", label: "HRV" },
          { id: "sleep", label: "Sleep", value: "7 h 10 min" },
          { id: "form", label: "Form", value: "0" },
          { id: "hr", label: "Resting HR", value: null },
        ]}
      />,
    );
    expect(screen.getAllByRole("term").map((term) => term.textContent)).toEqual(["Sleep", "Form"]);
    expect(screen.getAllByRole("definition").map((value) => value.textContent)).toEqual([
      "7 h 10 min",
      "0",
    ]);
  });

  it("renders nothing when every fact is missing or no action is offered", () => {
    const { container } = render(
      <>
        <FactsRow facts={[{ id: "hrv", label: "HRV", value: "" }]} />
        <ActionRow actions={[]} />
      </>,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("renders primary and secondary actions in order and keeps disabled ones inert", async () => {
    const approve = vi.fn();
    const later = vi.fn();
    render(
      <ActionRow
        actions={[
          { id: "approve", label: "Approve", emphasis: "primary", onClick: approve },
          { id: "later", label: "Not now", onClick: later },
          { id: "busy", label: "Sync now", onClick: later, disabled: true },
        ]}
      />,
    );
    const buttons = screen.getAllByRole("button");
    expect(buttons.map((button) => button.textContent)).toEqual(["Approve", "Not now", "Sync now"]);
    expect(buttons.map((button) => button.dataset.emphasis)).toEqual([
      "primary",
      "secondary",
      "secondary",
    ]);
    expect(buttons[2]).toBeDisabled();
    await userEvent.click(buttons[0]);
    await userEvent.click(buttons[1]);
    expect(approve).toHaveBeenCalledOnce();
    expect(later).toHaveBeenCalledOnce();
  });
});
