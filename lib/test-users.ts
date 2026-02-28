// Test users for MVP demo
export const TEST_USERS = {
  organizer: {
    id: 'a1111111-1111-1111-1111-111111111111',
    email: 'teacher@school.test',
    name: 'Mrs. Johnson',
    role: 'organizer' as const
  },
  parent1: {
    id: 'b2222222-2222-2222-2222-222222222222',
    email: 'parent1@family.test',
    name: 'John Smith',
    role: 'parent' as const
  },
  parent2: {
    id: 'c3333333-3333-3333-3333-333333333333',
    email: 'parent2@family.test',
    name: 'Sarah Wilson',
    role: 'parent' as const
  },
  parent3: {
    id: 'd4444444-4444-4444-4444-444444444444',
    email: 'parent3@family.test',
    name: 'Mike Brown',
    role: 'parent' as const
  }
}

export type TestUserKey = keyof typeof TEST_USERS
