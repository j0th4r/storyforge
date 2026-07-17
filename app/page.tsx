import Image from 'next/image';
import Link from 'next/link';
import { categories } from './_lib/categories';
import Reveal from './_components/Reveal';

export default function Home() {
	return (
		<div className="flex-1">
			<section className="mx-auto flex w-full max-w-5xl flex-col items-center gap-10 px-6 pb-16 pt-12 sm:flex-row sm:pt-20">
				<div className="flex-1 text-center sm:text-left">
					<h1
						className="sf-fade-up font-display text-4xl font-bold leading-tight text-indigo-950 sm:text-6xl"
						style={{ animationDelay: '80ms' }}
					>
						Create magical stories{' '}
						<span className="text-amber-500">starring you!</span>
					</h1>
					<p
						className="sf-fade-up mt-4 max-w-md text-lg text-slate-600"
						style={{ animationDelay: '220ms' }}
					>
						Pick an adventure, answer a few fun questions, and watch yourself
						become the hero of your very own storybook.
					</p>
					<div
						className="sf-fade-up mt-8 flex flex-col items-center gap-3 sm:flex-row"
						style={{ animationDelay: '360ms' }}
					>
						<Link
							href="/#adventures"
							className="group relative inline-flex items-center justify-center whitespace-nowrap rounded-full bg-amber-400 px-8 py-3 text-lg font-bold text-indigo-950 shadow-md transition-[transform,background-color,box-shadow] duration-200 ease-out hover:-translate-y-1 hover:bg-amber-300 hover:shadow-lg hover:shadow-amber-400/50 active:translate-y-0 active:scale-95"
						>
							<span className="relative z-10">Start creating stories</span>
							<span className="pointer-events-none absolute inset-0 overflow-hidden rounded-full">
								<span className="sf-sheen absolute inset-y-0 left-0 w-1/3 bg-linear-to-r from-transparent via-white/60 to-transparent" />
							</span>
							<span
								aria-hidden="true"
								className="sf-star pointer-events-none absolute -top-1.5 left-6 h-3 w-3 bg-white"
							/>
							<span
								aria-hidden="true"
								className="sf-star pointer-events-none absolute -bottom-1 right-9 h-2.5 w-2.5 bg-amber-100"
								style={{ animationDelay: '160ms' }}
							/>
							<span
								aria-hidden="true"
								className="sf-star pointer-events-none absolute -right-1.5 top-2 h-2 w-2 bg-white"
								style={{ animationDelay: '320ms' }}
							/>
						</Link>
						<Link
							href="/play/magical-kingdom"
							className="group relative inline-flex items-center justify-center whitespace-nowrap rounded-full border-2 border-indigo-300 px-8 py-3 text-lg font-bold text-indigo-800 transition-[transform,border-color,background-color,box-shadow] duration-200 ease-out hover:-translate-y-1 hover:border-indigo-500 hover:bg-white hover:shadow-md hover:shadow-indigo-300/50 active:translate-y-0 active:scale-95"
						>
							<span className="relative z-10">Play Magical Kingdom</span>
							<span className="pointer-events-none absolute inset-0 overflow-hidden rounded-full">
								<span className="sf-sheen absolute inset-y-0 left-0 w-1/3 bg-linear-to-r from-transparent via-indigo-200/50 to-transparent" />
							</span>
							<span
								aria-hidden="true"
								className="sf-star pointer-events-none absolute -top-1.5 right-6 h-2.5 w-2.5 bg-indigo-400"
							/>
							<span
								aria-hidden="true"
								className="sf-star pointer-events-none absolute -bottom-1 left-8 h-2 w-2 bg-amber-400"
								style={{ animationDelay: '220ms' }}
							/>
						</Link>
					</div>
				</div>
				<div
					className="sf-pop-in relative flex-1"
					style={{ animationDelay: '160ms' }}
				>
					<div className="overflow-hidden rounded-3xl shadow-lg">
						<Image
							src="/illustrations/cloud-castle.svg"
							alt="A golden castle floating on a fluffy cloud"
							width={560}
							height={315}
							priority
							className="h-auto w-full"
						/>
					</div>
					<Image
						src="/illustrations/mascot.svg"
						alt="Sparkle the dragon, the StoryForge mascot"
						width={110}
						height={110}
						className="sf-float absolute -bottom-6 -left-4 drop-shadow-md"
					/>
				</div>
			</section>

			<section id="adventures" className="scroll-mt-20 bg-white/70 py-16">
				<div className="mx-auto w-full max-w-5xl px-6">
					<Reveal>
						<h2 className="text-center font-display text-3xl font-bold text-indigo-950 sm:text-4xl">
							Choose your adventure
						</h2>
						<p className="mt-2 text-center text-slate-600">
							Every adventure asks its own questions and tells a brand-new
							story.
						</p>
					</Reveal>
					<div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
						{categories.map((category, i) => {
							const card = (
								<div
									className={`group flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-md transition-[transform,box-shadow] duration-300 ease-out ${
										category.comingSoon
											? 'opacity-70'
											: 'hover:-translate-y-1.5 hover:rotate-[-0.5deg] hover:shadow-xl'
									}`}
								>
									<div
										className={`flex h-44 items-center justify-center overflow-hidden ${category.tint} p-4`}
									>
										<Image
											src={category.image}
											alt={category.alt}
											width={280}
											height={160}
											className={`max-h-36 w-auto transition-transform duration-300 ease-out ${
												category.comingSoon ? '' : 'group-hover:scale-105'
											}`}
										/>
									</div>
									<div className="flex flex-1 flex-col p-5">
										<h3 className="font-display text-2xl font-bold text-indigo-950">
											<span className="sf-hover-wiggle inline-block">
												{category.emoji}
											</span>{' '}
											{category.title}
										</h3>
										<p className="mt-1 flex-1 text-slate-600">
											{category.tagline}
										</p>
										<span
											className={`mt-4 inline-block w-fit rounded-full px-4 py-1.5 text-sm font-bold transition-transform duration-200 ease-out ${
												category.comingSoon
													? 'bg-slate-100 text-slate-500'
													: 'bg-amber-400 text-indigo-950 group-hover:translate-x-1'
											}`}
										>
											{category.comingSoon
												? 'Coming soon'
												: 'Start your story →'}
										</span>
									</div>
								</div>
							);

							return (
								<Reveal key={category.slug} delay={i * 90} className="h-full">
									{category.comingSoon ? (
										card
									) : (
										<Link
											href={`/play/${category.slug}`}
											className="block h-full"
										>
											{card}
										</Link>
									)}
								</Reveal>
							);
						})}
					</div>
				</div>
			</section>
		</div>
	);
}
