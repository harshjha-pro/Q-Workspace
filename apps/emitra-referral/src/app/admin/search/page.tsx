export const metadata = { title: "Search" };

export default function AdminSearch() {
  return (
    <main className="mx-auto max-w-md p-4">
      <h1 className="text-2xl font-semibold">Search</h1>
      <input
        type="search"
        placeholder="Referral ID, customer, mobile, vehicle no., partner"
        className="mt-4 w-full rounded-xl border border-line bg-surface px-4 py-3"
      />
    </main>
  );
}
