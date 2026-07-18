const OFFERS = [
  {
    title: "Tuesday Half Price",
    description: "Standard seats are 50% off every Tuesday, all screens.",
    icon: "percent",
  },
  {
    title: "Student Discount",
    description: "Show a valid student ID at checkout for 20% off your booking.",
    icon: "school",
  },
  {
    title: "Family Bundle",
    description: "Book 4+ seats for the same showtime and save on VIP upgrades.",
    icon: "groups",
  },
];

export function OffersPage() {
  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-10">
      <h1 className="font-sans font-extrabold text-3xl text-on-surface tracking-tight mb-2">Offers</h1>
      <p className="text-on-surface-variant mb-2">Current promotions and ways to save.</p>
      <p className="text-xs text-on-surface-variant/70 mb-8">
        (Illustrative content — this project doesn't have a promotions/discount backend yet; prices shown elsewhere
        in the app are not affected by these.)
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {OFFERS.map((offer, i) => (
          <div
            key={offer.title}
            style={{ animationDelay: `${i * 100}ms` }}
            className="glass-panel rounded-2xl p-6 animate-fade-in-up opacity-0"
          >
            <span className="material-symbols-outlined text-3xl text-primary mb-3 block">{offer.icon}</span>
            <h3 className="font-semibold text-on-surface mb-1">{offer.title}</h3>
            <p className="text-sm text-on-surface-variant">{offer.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
