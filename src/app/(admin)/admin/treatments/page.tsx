import Link from '@/components/ui/AppLink'
import TreatmentList from '@/components/treatments/TreatmentList'
import ExportButton from '@/components/ui/ExportButton'
import { exportTreatmentRows } from '@/lib/actions/treatments'
import { treatmentColumns } from '@/lib/treatments/export'
import { listAllTreatments, listTreatmentTypes } from '@/lib/treatments/queries'

export default async function TreatmentsPage() {
  const [rows, types] = await Promise.all([listAllTreatments(), listTreatmentTypes()])
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">💆 היסטוריית טיפולים</h1>
        <div className="flex items-center gap-2">
          <ExportButton load={exportTreatmentRows} columns={treatmentColumns} sheetName="טיפולים" filePrefix="treatments" />
          <Link href="/admin/treatments/new" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
            טיפול חדש
          </Link>
        </div>
      </div>
      <TreatmentList rows={rows} types={types} />
    </div>
  )
}
