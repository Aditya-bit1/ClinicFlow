const ago = (m) => Date.now() - m * 60000

export const buildSeed = () => ({
  doctors: [
    { id: 'd1', name: 'Dr. Ananya Mishra', specialty: 'General Medicine', room: 'Room 1', languages: 'English, Hindi, Odia', availability: 'Available' },
    { id: 'd2', name: 'Dr. Rohit Verma', specialty: 'Paediatrics', room: 'Room 2', languages: 'English, Hindi', availability: 'Available' },
    { id: 'd3', name: 'Dr. Sneha Patnaik', specialty: 'Gynaecology', room: 'Room 3', languages: 'English, Odia, Bengali', availability: 'Available' },
    { id: 'd4', name: 'Dr. Imran Qureshi', specialty: 'Orthopaedics', room: 'Room 4', languages: 'English, Hindi, Telugu', availability: 'Off duty' },
    { id: 'd5', name: 'Dr. Kavita Rao', specialty: 'Dermatology', room: 'Room 5', languages: 'English, Hindi, Tamil', availability: 'Available' },
  ],
  patients: [
    { id: 'p1', token: 'CF-001', name: 'Sunita Behera', age: 54, gender: 'Female', language: 'Odia', symptoms: 'Fever and body ache for three days, mild cough.', status: 'Completed', doctorId: 'd1', registeredAt: ago(185), acceptedAt: ago(150), completedAt: ago(125) },
    { id: 'p2', token: 'CF-002', name: 'Aarav Sharma', age: 6, gender: 'Male', language: 'Hindi', symptoms: 'Cold and runny nose since two days, not eating well.', status: 'Completed', doctorId: 'd2', registeredAt: ago(170), acceptedAt: ago(140), completedAt: ago(115) },
    { id: 'p3', token: 'CF-003', name: 'Meena Kumari', age: 41, gender: 'Female', language: 'Hindi', symptoms: 'Itchy rash on both forearms for a week.', status: 'In consultation', doctorId: 'd5', registeredAt: ago(95), acceptedAt: ago(20) },
    { id: 'p4', token: 'CF-004', name: 'Ramesh Nayak', age: 63, gender: 'Male', language: 'Odia', symptoms: 'Chest pain on climbing stairs since morning, feeling sweaty.', status: 'Assigned', doctorId: 'd1', registeredAt: ago(60) },
    { id: 'p5', token: 'CF-005', name: 'Farhana Sheikh', age: 29, gender: 'Female', language: 'Bengali', symptoms: 'Irregular periods for three months, lower back pain.', status: 'Assigned', doctorId: 'd3', registeredAt: ago(52) },
    { id: 'p6', token: 'CF-006', name: 'Venkat Reddy', age: 47, gender: 'Male', language: 'Telugu', symptoms: 'Right knee pain and swelling after a fall yesterday.', status: 'Assigned', doctorId: 'd4', registeredAt: ago(44), reassignRequest: { reason: 'Doctor off duty today', at: ago(10), from: 'd4' } },
    { id: 'p7', token: 'CF-007', name: 'Pooja Das', age: 8, gender: 'Female', language: 'Odia', symptoms: 'Stomach ache and two episodes of vomiting.', status: 'Waiting', doctorId: null, registeredAt: ago(33) },
    { id: 'p8', token: 'CF-008', name: 'Gopal Iyer', age: 72, gender: 'Male', language: 'Tamil', symptoms: 'Breathlessness at night and swelling in both feet.', status: 'Waiting', doctorId: null, registeredAt: ago(21) },
    { id: 'p9', token: 'CF-009', name: 'Nisha Patel', age: 35, gender: 'Female', language: 'Gujarati', symptoms: 'Headache and tiredness for four days.', status: 'Waiting', doctorId: null, registeredAt: ago(12) },
    { id: 'p10', token: 'CF-010', name: 'Suresh Jena', age: 58, gender: 'Male', language: 'Odia', symptoms: 'Follow-up for blood sugar check, no new complaints.', status: 'Waiting', doctorId: null, registeredAt: ago(5) },
  ],
})
