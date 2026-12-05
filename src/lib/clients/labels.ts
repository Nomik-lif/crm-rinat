export const genderLabels: Record<string, string> = { female: 'אישה', male: 'גבר', other: 'אחר' }

export const inactiveLabel = (gender: string) => (gender === 'male' ? 'לא פעיל' : 'לא פעילה')

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('he-IL', { timeZone: 'Asia/Jerusalem', dateStyle: 'short' }).format(new Date(iso))
