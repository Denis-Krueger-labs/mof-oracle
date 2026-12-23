import React from 'react';
import { createRoot } from 'react-dom/client';
import NotFound from './NotFound';
import './not-found.css';

declare const __MOF_HOME__: string;
const home=typeof __MOF_HOME__==='string'?__MOF_HOME__:'/';
createRoot(document.getElementById('root')!).render(<React.StrictMode><NotFound home={home}/></React.StrictMode>);
