import React from "react";
import { ChevronUp as LucideChevronUp } from "lucide-react";
import {
	motion,
	AnimatePresence as FramerAnimatePresence,
} from "framer-motion";

const BackToTopButton = ({ show, onClick }) => {
	return (
		<FramerAnimatePresence>
			{show && (
				<motion.button
					initial={{
						opacity: 0,
						scale: 0.8,
						y: 20,
					}}
					animate={{
						opacity: 1,
						scale: 1,
						y: 0,
					}}
					exit={{
						opacity: 0,
						scale: 0.8,
						y: 20,
					}}
					onClick={
						onClick
					}
					className="fixed bottom-8 left-8 md:left-auto md:right-[340px] z-[100] w-12 h-12 bg-zinc-900 text-white rounded-full shadow-2xl flex items-center justify-center cursor-pointer hover:bg-zinc-800 active:scale-95 transition-all"
				>
					<LucideChevronUp
						size={
							24
						}
					/>
				</motion.button>
			)}
		</FramerAnimatePresence>
	);
};

export default BackToTopButton;
