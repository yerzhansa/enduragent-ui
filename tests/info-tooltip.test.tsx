import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { InfoTooltip } from "../src/components/info-tooltip";

const LABEL = "About training zones";
const BODY = "Zones come from your latest threshold test.";

function Zones(props: { readonly title?: string }) {
  return (
    <>
      <button type="button">Before</button>
      <InfoTooltip label={LABEL} title={props.title}>
        {BODY}
      </InfoTooltip>
      <button type="button">After</button>
    </>
  );
}

const trigger = () => screen.getByRole("button", { name: LABEL });
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 600)));

async function expectClosed() {
  await waitFor(() => expect(screen.queryByText(BODY)).not.toBeInTheDocument());
  expect(trigger()).toHaveAttribute("aria-expanded", "false");
}

async function expectOpen() {
  expect(await screen.findByText(BODY)).toBeVisible();
  expect(trigger()).toHaveAttribute("aria-expanded", "true");
}

describe("InfoTooltip", () => {
  it("renders the default trigger as a named native button with collapsed state", () => {
    render(<Zones />);

    expect(trigger().tagName).toBe("BUTTON");
    expect(trigger()).toHaveAttribute("type", "button");
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText(BODY)).not.toBeInTheDocument();
  });

  it("opens on hover and closes when the pointer leaves", async () => {
    const user = userEvent.setup();
    render(<Zones />);

    await user.hover(trigger());
    await expectOpen();

    await user.unhover(trigger());
    await expectClosed();
  });

  it("stays open after the pointer leaves when a click pinned it", async () => {
    const user = userEvent.setup();
    render(<Zones />);

    await user.click(trigger());
    await user.unhover(trigger());
    await settle();

    await expectOpen();
  });

  it("opens on keyboard focus without moving focus, and closes when focus leaves", async () => {
    const user = userEvent.setup();
    render(<Zones />);
    screen.getByRole("button", { name: "Before" }).focus();

    await user.tab();
    await expectOpen();
    expect(trigger()).toHaveFocus();

    await user.tab();
    expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
    await expectClosed();
  });

  it("closes on Escape and keeps focus on the trigger", async () => {
    const user = userEvent.setup();
    render(<Zones />);
    screen.getByRole("button", { name: "Before" }).focus();

    await user.tab();
    await expectOpen();
    await user.keyboard("{Escape}");

    await expectClosed();
    expect(trigger()).toHaveFocus();
  });

  it("returns focus to the trigger when Escape closes it from inside", async () => {
    const user = userEvent.setup();
    render(
      <>
        <button type="button">Before</button>
        <InfoTooltip label={LABEL}>
          {BODY} <a href="#help">How to fix this</a>
        </InfoTooltip>
      </>,
    );
    screen.getByRole("button", { name: "Before" }).focus();
    await user.tab();
    await user.tab();
    expect(screen.getByRole("link", { name: "How to fix this" })).toHaveFocus();

    await user.keyboard("{Escape}");

    await expectClosed();
    expect(trigger()).toHaveFocus();
  });

  it("still opens on keyboard focus after a press that did not focus the trigger", async () => {
    const user = userEvent.setup();
    render(<Zones />);
    fireEvent.pointerDown(trigger());
    fireEvent.pointerUp(trigger());
    screen.getByRole("button", { name: "Before" }).focus();

    await user.tab();

    await expectOpen();
  });

  it("toggles with Enter and Space", async () => {
    const user = userEvent.setup();
    render(<Zones />);
    screen.getByRole("button", { name: "Before" }).focus();
    await user.tab();
    await user.keyboard("{Escape}");
    await expectClosed();

    await user.keyboard("{Enter}");
    await expectOpen();
    await user.keyboard("{Enter}");
    await expectClosed();
    await user.keyboard(" ");
    await expectOpen();
    await user.keyboard(" ");
    await expectClosed();
    expect(trigger()).toHaveFocus();
  });

  it("toggles on click without the click's own focus closing it again", async () => {
    const user = userEvent.setup();
    render(<Zones />);

    await user.click(trigger());
    await settle();
    await expectOpen();
    expect(trigger()).toHaveFocus();

    await user.click(trigger());
    await expectClosed();
  });

  it("names the popup with the title and links it to the trigger", async () => {
    const user = userEvent.setup();
    render(<Zones title="Training zones" />);

    await user.click(trigger());

    const popup = screen.getByRole("dialog", { name: "Training zones" });
    expect(popup).toHaveAccessibleDescription(BODY);
    expect(trigger()).toHaveAttribute("aria-controls", popup.id);
    expect(trigger()).toHaveFocus();
  });

  it("names an untitled popup with the label", async () => {
    const user = userEvent.setup();
    render(<Zones />);

    await user.click(trigger());

    expect(screen.getByRole("dialog", { name: LABEL })).toHaveAccessibleDescription(BODY);
  });

  it("uses a custom link trigger that keeps its own name", async () => {
    const user = userEvent.setup();
    render(
      <>
        <button type="button">Before</button>
        <InfoTooltip
          label={LABEL}
          trigger={<a href="#restricted" aria-label="60 hidden by Strava. How to fix this" />}
          triggerContent="60 hidden by Strava"
        >
          {BODY}
        </InfoTooltip>
      </>,
    );
    const link = screen.getByRole("link", { name: "60 hidden by Strava. How to fix this" });
    expect(link).toHaveAttribute("href", "#restricted");
    expect(link).toHaveTextContent("60 hidden by Strava");
    expect(screen.queryByRole("button", { name: LABEL })).not.toBeInTheDocument();

    await user.hover(link);
    expect(await screen.findByText(BODY)).toBeVisible();
    expect(link).toHaveAttribute("aria-expanded", "true");
    await user.unhover(link);
    await waitFor(() => expect(screen.queryByText(BODY)).not.toBeInTheDocument());

    screen.getByRole("button", { name: "Before" }).focus();
    await user.tab();
    expect(link).toHaveFocus();
    expect(await screen.findByText(BODY)).toBeVisible();
  });
});
