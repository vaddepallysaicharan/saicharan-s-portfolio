import { ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";

export function StoryEntryButton({ onClick }: { onClick: () => void }) {
  return <motion.button className="entry" whileTap={{ scale: 0.98 }} onClick={onClick}>BEGIN MY STORY <ArrowUpRight size={17}/></motion.button>;
}
