#!/usr/bin/env webscript

// library imports

// project imports
import libs.Accounts.AccountTools;
import libs.API.Utils;
import libs.MainProcessJsonDB;


public void Process( int, string )
{
    Accounts.Login( API.retrieve( "token" ) );
}
