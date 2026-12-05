import type { Metadata } from "next"
import { PageHead } from "@/components/app/page-head"
import { BookingsList } from "@/components/app/bookings-list"

export const metadata: Metadata = { title: "Bookings", alternates: { canonical: "/app/bookings" } }

export default function BookingsPage() {
  return (
    <>
      <PageHead title="Bookings" lead="Upcoming appointments, including the ones Baton booked from WhatsApp and the website demo. With the calendar adapter on, these are created in Cal.com too." />
      <BookingsList />
    </>
  )
}
