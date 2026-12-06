-- Suppression complète et atomique du compte de l'utilisateur connecté.
-- Tout s'exécute dans une seule transaction : si une étape échoue, rien
-- n'est supprimé et l'application affiche « Deletion failed ».
--
-- Les tables sociales (comments, comment_likes, follows) ne sont pas créées
-- par les migrations du dépôt : on vérifie donc leur existence avant de
-- les vider, pour que la fonction marche quel que soit le schéma réel.
--
-- L'avatar est supprimé côté client via l'API Storage (Supabase interdit la
-- suppression directe dans storage.objects).

CREATE OR REPLACE FUNCTION public.delete_my_account()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_table text;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;

  -- Données sociales : likes d'abord, puis commentaires, puis abonnements
  -- dans les deux sens (comptes suivis et abonnés).
  IF to_regclass('public.comment_likes') IS NOT NULL THEN
    EXECUTE 'DELETE FROM public.comment_likes WHERE user_id = $1' USING v_user_id;
  END IF;
  IF to_regclass('public.comments') IS NOT NULL THEN
    EXECUTE 'DELETE FROM public.comments WHERE user_id = $1' USING v_user_id;
  END IF;
  IF to_regclass('public.follows') IS NOT NULL THEN
    EXECUTE 'DELETE FROM public.follows WHERE follower_id = $1 OR following_id = $1'
      USING v_user_id;
  END IF;

  -- Données personnelles déjà effacées par l'ancien flux client : on les
  -- supprime explicitement au cas où une clé étrangère ne serait pas en cascade.
  FOREACH v_table IN ARRAY ARRAY[
    'user_watchlist', 'user_watched', 'followed_shows', 'watched_episodes',
    'movie_followers', 'notifications', 'collections', 'push_subscriptions',
    'notification_preferences', 'profiles'
  ] LOOP
    IF to_regclass('public.' || v_table) IS NOT NULL THEN
      EXECUTE format('DELETE FROM public.%I WHERE user_id = $1', v_table)
        USING v_user_id;
    END IF;
  END LOOP;

  -- Enfin le compte d'authentification ; les autres tables liées à
  -- auth.users par ON DELETE CASCADE sont nettoyées automatiquement.
  DELETE FROM auth.users WHERE id = v_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_my_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_my_account() TO authenticated;
