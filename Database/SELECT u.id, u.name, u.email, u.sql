SELECT u.id, u.name, u.email, u.role,
       p.organisation, p.occupation, p.created, p.last_login
FROM users u
LEFT JOIN user_profiles p ON p.user_id = u.id
ORDER BY u.id;