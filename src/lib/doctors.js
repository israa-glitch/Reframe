// Doctors are users with the role "doctor". Only these fields are public.
export const PUBLIC_DOCTOR_FIELDS = 'name specialization rate bio available';

export function toPublicDoctor(user) {
    return {
        _id: user._id.toString(),
        name: user.name,
        specialty: user.specialization || 'General Therapist',
        rate: user.rate ?? null,
        bio: user.bio || '',
        available: user.available,
    };
}
