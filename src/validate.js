import { STATUSES, LANGUAGES } from './utils.js'

const isStr = (v) => typeof v === 'string'
const isNum = (v) => typeof v === 'number' && Number.isFinite(v)
const txt = (v, max) => isStr(v) && v.trim() !== '' && v.length <= max
const optNum = (v) => v === undefined || v === null || isNum(v)

const validDoctor = (d) =>
  d && typeof d === 'object' && isStr(d.id) && d.id && txt(d.name, 100) && txt(d.specialty, 100) &&
  txt(d.room, 50) && txt(d.languages, 200) && ['Available', 'Off duty'].includes(d.availability)

const validPatient = (p) =>
  p && typeof p === 'object' && isStr(p.id) && p.id && isStr(p.token) && /^CF-\d{3,}$/.test(p.token) &&
  txt(p.name, 100) && Number.isInteger(p.age) && p.age >= 0 && p.age <= 120 &&
  ['Female', 'Male', 'Other'].includes(p.gender) && LANGUAGES.includes(p.language) &&
  txt(p.symptoms, 2000) && STATUSES.includes(p.status) && (p.doctorId === null || isStr(p.doctorId)) &&
  isNum(p.registeredAt) && optNum(p.acceptedAt) && optNum(p.completedAt) &&
  (p.alertReviewed === undefined || typeof p.alertReviewed === 'boolean') &&
  (p.reassignRequest == null || (typeof p.reassignRequest === 'object' && !Array.isArray(p.reassignRequest) && isStr(p.reassignRequest.reason) && p.reassignRequest.reason.trim() !== '' &&
    isNum(p.reassignRequest.at) && isStr(p.reassignRequest.from))) &&
  (p.declinedBy === undefined || (Array.isArray(p.declinedBy) && p.declinedBy.every(isStr)))

/** Returns the same object if it is a structurally valid ClinicFlow state, otherwise null. All-or-nothing. */
export function validateState(s) {
  if (!s || typeof s !== 'object' || !Array.isArray(s.doctors) || !Array.isArray(s.patients)) return null
  if (!s.doctors.every(validDoctor) || !s.patients.every(validPatient)) return null
  const docIds = new Set(s.doctors.map((d) => d.id))
  if (docIds.size !== s.doctors.length) return null
  if (new Set(s.patients.map((p) => p.id)).size !== s.patients.length) return null
  if (new Set(s.patients.map((p) => p.token)).size !== s.patients.length) return null
  if (!s.patients.every((p) => p.doctorId === null || docIds.has(p.doctorId))) return null
  // Relationship checks between status, doctor, timestamps and reassignment metadata.
  const consistent = (p) => {
    if (p.reassignRequest && (
      p.status !== 'Assigned' || p.reassignRequest.from !== p.doctorId ||
      p.reassignRequest.at < p.registeredAt
    )) return false
    switch (p.status) {
      case 'Waiting':
        return p.doctorId === null && p.acceptedAt == null && p.completedAt == null && !p.reassignRequest
      case 'Assigned':
        return p.doctorId !== null && p.acceptedAt == null && p.completedAt == null
      case 'In consultation':
        return p.doctorId !== null && isNum(p.acceptedAt) && p.acceptedAt >= p.registeredAt && p.completedAt == null && !p.reassignRequest
      case 'Completed':
        return p.doctorId !== null && isNum(p.acceptedAt) && isNum(p.completedAt) &&
          p.acceptedAt >= p.registeredAt && p.completedAt >= p.acceptedAt && !p.reassignRequest
      default: return false
    }
  }
  if (!s.patients.every(consistent)) return null
  // A doctor can have at most one active consultation and cannot be Off duty during it.
  const consulting = s.patients.filter((p) => p.status === 'In consultation')
  const consultingByDoctor = new Set(consulting.map((p) => p.doctorId))
  if (consultingByDoctor.size !== consulting.length) return null
  if (consulting.some((p) => s.doctors.find((d) => d.id === p.doctorId)?.availability === 'Off duty')) return null
  return s
}
