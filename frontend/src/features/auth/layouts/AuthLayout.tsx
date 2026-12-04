import { Outlet, useMatch } from "react-router-dom";
import AuthProductPreview from "./AuthProductPreview";

export default function AuthLayout() {
	//added by malaamir
	const isLogin = useMatch("/login");

	if (isLogin) {
		return (
			<main className="relative isolate min-h-screen bg-[#151925]">
				<div
					aria-hidden="true"
					className="pointer-events-none absolute inset-0"
					style={{
						backgroundImage:
							"radial-gradient(ellipse at 72% 48%, rgba(118, 73, 255, .28), transparent 62%)",
					}}
				/>

				<div
					aria-hidden="true"
					className="pointer-events-none absolute inset-0"
					style={{
						backgroundImage:
							"radial-gradient(circle, rgba(196, 174, 255, .32) 1px, transparent 1px)",
						backgroundSize: "24px 24px",
						maskImage: "radial-gradient(ellipse at center, #000 25%, transparent 100%)",
					}}
				/>

				<div className="relative mx-auto grid min-h-screen max-w-[1440px] items-center gap-10 px-6 py-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:px-10">
					<div className="mx-auto w-full max-w-md">
						<h1 className="mb-10 flex items-center gap-3 text-2xl font-bold text-white">
							<span className="grid h-12 w-12 place-items-center rounded-2xl bg-[linear-gradient(135deg,#8b60ff,#5935ff)] text-lg">
								DF
							</span>
							DocFlow
						</h1>

						<Outlet />
					</div>

					<div className="relative hidden min-w-0 lg:block">
						<div
							aria-hidden="true"
							className="pointer-events-none absolute inset-y-10 -left-5 w-px bg-gradient-to-b from-transparent via-[#A88AFF]/20 to-transparent"
						/>
						<div className="hidden min-w-0 lg:block">
							<AuthProductPreview />
						</div>
					</div>
				</div>
			</main>
		);
	}
	//end
	return (
		<main className="flex min-h-screen items-center justify-center bg-[#0D1117] p-4 sm:p-6">
			<div className="grid min-h-[600px] w-full max-w-6xl grid-cols-1 gap-2 overflow-hidden rounded-3xl border border-[#26303D] bg-[#11171E] md:grid-cols-[45%_55%]">
				{/* Left branding panel */}
				<section className="relative flex flex-col justify-between overflow-hidden rounded-3xl bg-[radial-gradient(ellipse_at_30%_25%,#31205c,#131824_65%)] p-8 md:p-12">
					<div className="flex items-center gap-3">
						<div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#8b60ff,#5935ff)] text-lg font-bold text-white shadow-lg shadow-purple-900/30">
							DF
						</div>

						<span className="text-2xl font-bold tracking-tight text-white">
							DocFlow
						</span>
					</div>

					<div className="max-w-md">
						<h1 className="text-4xl font-bold leading-tight tracking-tight text-[#F2F3F7]">
							A shared space.
							<br />A clear next step.
						</h1>

						<p className="mt-6 max-w-sm text-base leading-7 text-[#ABB7C9]">
							Bring your documents, your ideas and your people together. Make
							progress, together.
						</p>
					</div>

					<div className="text-sm font-medium tracking-wide text-[#ABB7C9]/70">
						A little less scattered. A lot more connected.
					</div>
				</section>
				<section className="flex items-center justify-center rounded-3xl bg-[#0E141B] p-8 md:p-12">
					<Outlet />
				</section>
			</div>
		</main>
	);
}
