
// Library imports

// Project imports
import libs.API.Utils;
import libs.Database.Utils;


public namespace API {

    // Makes sure that the caller owns the API key that belongs to the given identifier.
    // Has to be called by every endpoint that reads or modifies user specific data.
    public bool VerifyApiKey() throws {
        var apiKey     = retrieve( "apiKey" );
        var identifier = retrieve( "identifier" );

        if ( !apiKey || !identifier ) {
            throw "API key verification failed!";
        }

        Database.Query( "SELECT COUNT(*) AS matches FROM user_data WHERE api_key = '" + apiKey + "' AND identifier = '" + identifier + "'" );
        Database.FetchRow();

        if ( cast<int>( Database.GetFieldValue( "matches" ) ) != 1 ) {
            throw "API key verification failed!";
        }

        return true;
    }

}
