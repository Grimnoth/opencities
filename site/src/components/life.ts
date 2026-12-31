"use client";
import { useEffect, useState } from "react";
import type { Life } from "./scene";

const PEOPLE = "opencities-street-life", ANIMALS = "opencities-wildlife";
const keep = (key: string, value: string | null) => { try { if (value) localStorage.setItem(key, value); else localStorage.removeItem(key); } catch { /* storage is blocked */ } };
/** Simulated people on the streets, whom nobody gets, or loads, without turning them on, and the birds and squirrels of the city, who are there from the start. The browser remembers both. */
export function useLife(): Life & { onArriving: (state: Life["arriving"]) => void } {
  const [people, setPeople] = useState(false), [animals, setAnimals] = useState(true), [arriving, setArriving] = useState<Life["arriving"]>("idle");
  useEffect(() => { try { setPeople(localStorage.getItem(PEOPLE) === "on"); setAnimals(localStorage.getItem(ANIMALS) !== "off"); } catch { /* storage is blocked */ } }, []);
  return {
    people, animals, arriving, onArriving: setArriving,
    onPeople: (on) => { setPeople(on); keep(PEOPLE, on ? "on" : null); },
    onAnimals: (on) => { setAnimals(on); keep(ANIMALS, on ? null : "off"); },
  };
}
