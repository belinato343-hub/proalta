REVOKE EXECUTE ON FUNCTION public.is_hospital_admin_of(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_hospital_admin_of(uuid) TO authenticated, service_role;