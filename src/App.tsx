import {Navbar} from '../layouts/navbar.tsx'
import {Hero} from '../layouts/home/hero.tsx'
import {Section1} from '../layouts/home/section1.tsx'
import {Section2} from '../layouts/home/section2.tsx'
import {Section3} from '../layouts/home/section3.tsx'
import {Section4} from '../layouts/home/section4.tsx'
import {Section5} from '../layouts/home/section5.tsx'
import {Section6} from '../layouts/home/section6.tsx'
import {Footer} from '../layouts/footer.tsx'

import { SmoothScrollProvider } from "../lib/smoothScrollProvider.tsx";
import {ScrollTop} from '../components/scrollTop.tsx';
import {BrowserRouter, Route, Routes, useParams} from "react-router";
import {RouteTransitionProvider} from '../lib/routeTransition.tsx';

import Games from "./pages/games.tsx";
import Minecraft from "./pages/minecraft.tsx";
import News from "./pages/news.tsx";
import Support from "./pages/support.tsx";
import About from "./pages/about.tsx";
import Careers from "./pages/careers.tsx";
import AdminDashboard from "./pages/admin.tsx";
import type {HeroContentData} from "../lib/studioApi.ts";
import { useSectionObject } from "../hooks/useSectionObject.ts";
import {ErrorPage} from "./pages/errorPage.tsx";
import {GameSlugRoute} from "./pages/games/gameSlugRoute.tsx";
import {NewYearOverlay} from "../components/newYearOverlay.tsx";
import {useState} from "react";

function GameDetailRoute() {
    const { slug } = useParams();
    if (!slug) return <ErrorPage code="404" />;
    return <GameSlugRoute slug={slug} />;
}

function HomeContent() {
    const { data: hero } = useSectionObject<HeroContentData>("hero");
    const [introLocked, setIntroLocked] = useState(() => Date.now() < new Date(2027, 0, 1, 0, 0, 0, 0).getTime());

    return (
        <>
            <NewYearOverlay onIntroStateChange={setIntroLocked} />
            <div id="hero" className={"max-w-full overflow-x-clip"}>
                <Hero backgroundSrc={hero?.backgroundSrc ?? ""} backgroundType={hero?.backgroundType ?? "image"} videoPosterSrc={hero?.videoPosterSrc} headlineLines={hero?.headlineLines ?? []} description={hero?.description ?? ""}/>
            </div>
            <Section1 autoPlayInterval={5000} />
            <Section2 />
            <Section3 />
            <Section4 />
            <Section5 />
            <Section6 />
        </>
    );
}

export default function App() {
    return (
        <SmoothScrollProvider>
            <div className="min-h-screen overflow-guard">
                <BrowserRouter>
                    <RouteTransitionProvider>
                        <Navbar />
                        <main className={"overflow-x-hidden"}>
                            <Routes>
                                <Route path="/" element={<HomeContent />} />
                                <Route path="/minecraft" element={<Minecraft />} />
                                <Route path="/news" element={<News />} />
                                <Route path="/games" element={<Games />} />
                                <Route path="/games/:slug" element={<GameDetailRoute/>} />
                                <Route path="/support" element={<Support />} />
                                <Route path="/about" element={<About />} />
                                <Route path="/careers" element={<Careers />} />
                                <Route path="/s" element={<AdminDashboard />} />
                                <Route path="*" element={<ErrorPage code="404" />} />
                            </Routes>
                        </main>
                        <Footer />
                        <ScrollTop targetSelector="#hero" offsetAfterSection={40} />
                    </RouteTransitionProvider>
                </BrowserRouter>
            </div>
        </SmoothScrollProvider>
    );
}