export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <main className="py-6">
      {children}
    </main>
  )
}
