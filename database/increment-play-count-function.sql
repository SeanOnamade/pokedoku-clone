-- Function to increment play count for shared puzzles
-- This function safely increments the play_count column for a shared puzzle

CREATE OR REPLACE FUNCTION increment_shared_puzzle_play_count(share_code_param TEXT)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Increment the play_count for the puzzle with the given share_code
  UPDATE shared_puzzles 
  SET 
    play_count = play_count + 1,
    updated_at = NOW()
  WHERE share_code = share_code_param;
  
  -- Log if no puzzle was found (for debugging)
  IF NOT FOUND THEN
    RAISE NOTICE 'No shared puzzle found with share_code: %', share_code_param;
  END IF;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION increment_shared_puzzle_play_count(TEXT) TO authenticated;
