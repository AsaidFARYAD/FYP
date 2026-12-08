// Loads data for a page and remembers whether it is loading, ready or failed.
//
//   const { status, data, error, reload, setData } = useLoad(() => fetchJob(id), [id]);
//   status is 'loading', 'ready' or 'error'; error is the describeError() result.
import { useCallback, useEffect, useState } from 'react';
import { describeError } from '../api/client.js';

export function useLoad(load, deps) {
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(load, deps);

  const reload = useCallback(() => {
    let current = true;
    run()
      .then((data) => current && setState({ status: 'ready', data, error: null }))
      .catch((err) => current && setState({ status: 'error', data: null, error: describeError(err) }));
    return () => { current = false; };
  }, [run]);

  useEffect(() => {
    setState({ status: 'loading', data: null, error: null });
    return reload();
  }, [reload]);

  const setData = (data) => setState({ status: 'ready', data, error: null });
  return { ...state, reload, setData };
}
