"use client";

import { useState } from "react";
import { TabBar } from "@/components/ui/tab-bar";
import { PageHeader } from "@/components/layout/page-header";
import { Milestones } from "@/components/profile/milestones";
import { Professional } from "@/components/profile/professional";
import { Roadmap } from "@/components/profile/roadmap";
import { Stories } from "@/components/profile/stories";
import { Strategy } from "@/components/profile/strategy";

const TABS = [["strategy", "Vision & phase"], ["roadmap", "Roadmap"], ["milestones", "Milestones"], ["professional", "Professional profile"], ["stories", "Stories"]] as const;

export default function ProfilePage() {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("strategy");
  return (
    <>
      <PageHeader eyebrow="My Profile" title="Career strategy" intro="Your long-term direction lives here: the vision, the years ahead in bands, the milestones, and how you describe yourself." />
      <TabBar value={tab} onChange={setTab} items={TABS} label="Profile sections" />
      {tab === "stories" ? <Stories /> : tab === "roadmap" ? <Roadmap /> : tab === "milestones" ? <Milestones /> : tab === "professional" ? <Professional /> : <Strategy />}
    </>
  );
}
