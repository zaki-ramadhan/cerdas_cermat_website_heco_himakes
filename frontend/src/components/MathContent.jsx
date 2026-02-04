import React, { useEffect, useRef } from "react";
import { cn, renderMath, sanitizeHtml } from "@/utils/utils";

export const MathContent = React.memo(({ content, className }) => {
	const containerRef = useRef(null);

	useEffect(() => {
		if (containerRef.current) {
			renderMath(
				containerRef.current,
			);
			const timer =
				setTimeout(
					() =>
						renderMath(
							containerRef.current,
						),
					100,
				);
			return () =>
				clearTimeout(
					timer,
				);
		}
	}, [content]);

	return (
		<div
			ref={
				containerRef
			}
			className={cn(
				"[&_ul]:list-disc [&_ol]:list-decimal [&_li]:ml-4 !overflow-visible !min-h-0",
				className,
			)}
			dangerouslySetInnerHTML={{
				__html: sanitizeHtml(
					content,
				),
			}}
		/>
	);
});

export default MathContent;
