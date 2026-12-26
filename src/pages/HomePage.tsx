import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useGetListingsQuery } from "@/state/listing/api";
import { useGetCartQuery } from "@/state/cart/api";
import { useAuthSelector } from "@/state/auth/selectors";
import Layout from "../components/Layout";
import CategoriesSection from "../components/CategoriesSection";
import StaySearch from "../components/StaySearch";
import { Button } from "@/src/components/ui/button";
import { Badge } from "@/src/components/ui/badge";
import { Skeleton } from "@/src/components/ui/skeleton";
import { Search, ShoppingCart, Heart, ArrowRight, Check, Star, Users, Zap, Truck, Clock3, CalendarDays, ShieldCheck, Sparkles, MapPin } from "lucide-react";
import type { Listing } from "@/types/listing.types";
import { locale } from "@/src/components/layout/locale";
import { useStayAvailability } from "@/src/features/rental/useStayAvailability";
import WorkshopsSection from "../components/WorkshopsSection";
import HeroMedia from "../components/HeroMedia";
import SellersSection from "../components/SellersSection";
import GallerySection from "../components/GallerySection";
import TestimonialsSection from "../components/TestimonialsSection";
import ContactBlock from "../components/ContactBlock";
import NearMeButton from "../components/NearMeButton";
import FeaturedMedia from "../components/FeaturedMedia";
import TrackList from "../components/TrackList";
import MediaGrid from "../components/MediaGrid";
import MediaCard from "../components/MediaCard";
import PackagesSection from "../components/PackagesSection";
import { Entrance, LiftCard, Reveal } from "../components/motion/Effects";
import { HeroFloats, HeroTitle } from "../components/motion/HeroStage";
import HomeMarketplaceSections from "@/src/features/home/HomeMarketplaceSections";

/** How far "Near me" looks, in kilometres (Tradly's `max_distance`). */
const NEAR_ME_KM = 25;

/** Dates and guests chosen in StaySearch ride along to the listing page, which reads them to prefill its picker. */
const STAY_PARAMS = ["start_at", "end_at", "adults", "children"];

function ListingCard({ listing }: { listing: Listing }) {
  const image = listing.images[0];
  const [searchParams] = useSearchParams();
  const stay = new URLSearchParams();
  STAY_PARAMS.forEach((key) => { const value = searchParams.get(key); if (value) stay.set(key, value); });
  const stayQuery = stay.toString();

  return (
    <LiftCard>
    <Link to={`/l/${listing.slug || listing.id}${stayQuery ? `?${stayQuery}` : ""}`} className="block group">
      <div className="card-product">
        {/* Image */}
        <div className="aspect-square overflow-hidden bg-coffee-secondary/20 relative">
          {image ? (
            <img
              src={image}
              alt={listing.title}
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground text-sm">
              No image
            </div>
          )}
          {listing.offer_percent > 0 && (
            <Badge className="absolute top-2 left-2 bg-destructive text-destructive-foreground text-xs">
              {listing.offer_percent}% off
            </Badge>
          )}
          {listing.liked && (
            <span className="absolute top-2 right-2 text-destructive">
              <Heart className="h-4 w-4 fill-current" />
            </span>
          )}
          {listing.in_cart && (
            <div className="absolute bottom-2 right-2">
              <Badge className="bg-green-600 text-white text-[10px]">In cart</Badge>
            </div>
          )}
        </div>

        {/* Info */}
        <div className="p-4">
          <p className="text-xs text-muted-foreground mb-1">{listing.account?.name}{listing.distance > 0 && <span> · {locale.labels.nearMeAway.replace("{d}", listing.distance < 1000 ? `${Math.round(listing.distance)} m` : `${(listing.distance / 1000).toFixed(1)} km`)}</span>}</p>
          <h3 className="font-display text-sm font-semibold text-foreground mb-2 line-clamp-2 leading-snug">
            {listing.title}
          </h3>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {/* @sky:slot card-price — how the price reads on the card */}
              <span className="font-display text-base font-bold text-coffee-accent">
                {listing.offer_price?.formatted}
              </span>
              {/* @sky:slot-end */}
              {listing.offer_percent > 0 && (
                <span className="text-xs text-muted-foreground line-through">
                  {listing.list_price?.formatted}
                </span>
              )}
            </div>
            <Button size="sm" className="btn-hero h-7 px-2 text-xs opacity-0 group-hover:opacity-100 transition-opacity">
              {/* @sky:slot card-cta — label on the card button */}
              <ShoppingCart className="h-3 w-3 mr-1" />
              Add
              {/* @sky:slot-end */}
            </Button>
          </div>
        </div>
      </div>
    </Link>
    </LiftCard>
  );
}

function ListingCardSkeleton() {
  return (
    <div className="rounded-xl overflow-hidden border border-border">
      <Skeleton className="aspect-square w-full" />
      <div className="p-4 space-y-2">
        <Skeleton className="h-3 w-1/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-5 w-1/2" />
      </div>
    </div>
  );
}

/** Clickable category tile — pass emoji + name + optional count */
function CategoryCard({ emoji, name, count, href = "#" }: { emoji: string; name: string; count?: number; href?: string }) {
  return (
    <Link to={href} className="group flex flex-col items-center gap-2 p-4 rounded-xl border border-border bg-card hover:bg-coffee-secondary/30 hover:border-coffee-accent/40 transition-all duration-200 text-center">
      <span className="text-3xl">{emoji}</span>
      <span className="text-sm font-medium text-foreground group-hover:text-coffee-accent transition-colors">{name}</span>
      {count !== undefined && <span className="text-xs text-muted-foreground">{count.toLocaleString()}</span>}
    </Link>
  );
}

/** Trust / feature highlight badge — icon + title + one-line description */
function TrustBadge({ icon: Icon, title, description }: { icon: React.ElementType; title: string; description: string }) {
  return (
    <div className="flex items-start gap-3 p-4">
      <div className="shrink-0 w-9 h-9 rounded-lg bg-coffee-accent/10 flex items-center justify-center">
        <Icon className="h-4 w-4 text-coffee-accent" />
      </div>
      <div>
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
      </div>
    </div>
  );
}

/** Section header with optional CTA link */
function SectionHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: { label: string; href: string } }) {
  return (
    <div className="flex items-end justify-between mb-6">
      <div>
        <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground">{title}</h2>
        {subtitle && <p className="text-muted-foreground text-sm mt-1">{subtitle}</p>}
      </div>
      {action && (
        <Link to={action.href} className="text-sm font-medium text-coffee-accent hover:underline flex items-center gap-1 shrink-0">
          {action.label} <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  );
}

/** Stat / metric card — big number + label */
function StatCard({ value, label }: { value: string; label: string }) {
  return (
    <div className="text-center p-6">
      <p className="font-display text-4xl font-bold text-coffee-accent">{value}</p>
      <p className="text-sm text-muted-foreground mt-1">{label}</p>
    </div>
  );
}

export default function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(() => searchParams.get("search_key") ?? "");
  const [page, setPage] = useState(1);
  const isAuthenticated = useAuthSelector(s => s.isAuthenticated);

  useEffect(() => { setSearch(searchParams.get("search_key") ?? ""); setPage(1); }, [searchParams]);

  // ?category= is set by the category tabs (CategoriesSection variant="tabs"); empty means all listings.
  const categoryId = Number(searchParams.get("category")) || undefined;
  // ?lat=&lon= is set by NearMeButton. Tradly then returns only listings within NEAR_ME_KM of that point, nearest first,
  // and fills each listing's `distance` (metres).
  const latParam = Number(searchParams.get("lat"));
  const lonParam = Number(searchParams.get("lon"));
  const near = searchParams.get("lat") && searchParams.get("lon") && Number.isFinite(latParam) && Number.isFinite(lonParam) ? { lat: latParam, lon: lonParam } : undefined;

  const { data, isLoading, isFetching, isError } = useGetListingsQuery({
    page,
    limit: 20,
    ...(search ? { search_key: search } : {}),
    ...(categoryId ? { category_id: categoryId } : {}),
    ...(near ? { latitude: near.lat, longitude: near.lon, max_distance: NEAR_ME_KM, sort: "nearest_distance" } : {}),
  });

  // Prefetch cart so header count is populated
  useGetCartQuery(undefined, { skip: !isAuthenticated });

  const stay = useStayAvailability(data?.listings ?? []);
  const listings = stay.listings;
  const totalRecords = data?.total_records ?? 0;
  const totalPages = Math.ceil(totalRecords / 20);

  return (
    <Layout className="py-8">
      {/* Hero strip */}
      <div className={/* @sky:slot hero-class — the hero container: background, padding, shape and alignment (a grid here puts the copy and hero-aside side by side) */ "relative mb-10 flex min-h-[34rem] flex-col items-center justify-center overflow-hidden rounded-3xl bg-[var(--hero-bg,#5b21ff)] px-6 py-32 text-center text-[var(--hero-ink,#ffffff)] md:min-h-[40rem] md:py-16" /* @sky:slot-end */}>
        {/* @sky:slot hero-media — optional moving background for the hero: <HeroMedia /> (video or WebGL2 animation) */}
        {/* @sky:slot-end */}
        <div className={/* @sky:slot hero-inner-class — the copy column */ "z-10 w-full max-w-2xl" /* @sky:slot-end */}>
        {/* @sky:design hero-copy — headline + subtitle. Freely rewrite copy/markup; keep the search block below untouched. */}
        {/* Inside the hero-copy zone, so a template that writes its own hero also leaves the floating pictures out. */}
        <HeroFloats listings={listings} />
        <HeroTitle text="Discover Amazing Products" className="mb-5 font-display text-4xl font-bold leading-[1.05] text-[var(--hero-pop,#ffe500)] md:text-7xl" />
        <Entrance>
        <p className="mx-auto mb-8 max-w-md text-base font-medium md:text-lg">
          Browse our curated marketplace and find exactly what you're looking for.
        </p>
        </Entrance>
        {/* @sky:end */}
        <div className={/* @sky:slot hero-search-class — wrapper of the search box (for example "[&>div]:mx-0 [&>div]:max-w-xl" to align it left) */ "[&_input]:rounded-full [&_input]:border-0 [&_input]:bg-white [&_input]:py-3.5 [&_input]:text-neutral-900 [&_input]:shadow-xl" /* @sky:slot-end */}>
        {/* @sky:logic search — DO NOT EDIT (bound to search/page state) */}
        <div className="relative max-w-md mx-auto">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            placeholder="Search listings…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); setSearchParams(e.target.value ? { search_key: e.target.value } : {}, { replace: true }); }}
          />
        </div>
        {/* @sky:end */}
        </div>
        </div>
        {/* @sky:slot hero-aside — optional second column of the hero (a picture, a featured item, a player); `listings` is in scope */}
        {/* @sky:slot-end */}
      </div>

      {/* @sky:slot home-trust — optional strip under the hero (trust, delivery, guarantees) */}
      {/* @sky:slot-end */}

      {/* @sky:slot categories — how the categories are shown: tiles by default, a template may use tabs that filter the listings */}
      {/* @sky:component categories — DO NOT REPLACE with hardcoded data; use CategoriesSection which fetches live from the API */}
      <Reveal className="mb-10">
        <CategoriesSection limit={12} />
      </Reveal>
      {/* @sky:end */}
      {/* @sky:slot-end */}

      {/* States */}
      {isError && (
        <p className="text-center text-destructive py-12 text-sm">Failed to load listings.</p>
      )}

      {/* @sky:slot grid-heading — optional heading above the listings grid */}
      {/* @sky:slot-end */}

      <div id="listings" />
      {stay.filtering && (
        <p className="mb-4 text-sm text-muted-foreground" role="status">
          {stay.checking ? locale.labels.stayChecking : stay.hidden > 0 ? locale.labels.stayHidden.replace("{n}", String(stay.hidden)) : locale.labels.stayAllFree}
        </p>
      )}
      {/* @sky:slot listing-grid — how the listings are laid out; a template may show a list or menu instead of cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
        {isLoading
          ? Array.from({ length: 10 }).map((_, i) => <ListingCardSkeleton key={i} />)
          : listings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
      </div>
      {/* @sky:slot-end */}

      {!isLoading && listings.length === 0 && !isError && (
        <div className="text-center py-20">
          <p className="text-muted-foreground text-sm">{near ? locale.labels.nearMeNone.replace("{r}", String(NEAR_ME_KM)) : "No listings found."}</p>
        </div>
      )}

      {/* @sky:slot home-extra — optional sections for this kind of business (how it works, FAQ, story) */}
      {/* @sky:slot-end */}

      <HomeMarketplaceSections />

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 mt-12">
          <Button
            variant="outline"
            className="btn-secondary"
            disabled={page <= 1 || isFetching}
            onClick={() => setPage((p) => p - 1)}
          >
            ← Prev
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            className="btn-secondary"
            disabled={page >= totalPages || isFetching}
            onClick={() => setPage((p) => p + 1)}
          >
            Next <ArrowRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      )}
    </Layout>
  );
}
