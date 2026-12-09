import TreatmentTypes from '@/components/treatments/TreatmentTypes'
import { listTreatmentTypes } from '@/lib/treatments/queries'

export default async function TreatmentTypesPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <TreatmentTypes types={await listTreatmentTypes()} />
    </div>
  )
}
