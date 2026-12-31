
// library import
import libJsonBuilder.StructuredBuilder;
import System.Exception;

// project imports
import Database;


public void Main( int argc, string args ) modify {
	try {
		Database.connect();
		Database.begin();

		if ( Execute( argc, args ) ) {
			Json.AddElement( "result", "success" );
		}
		else {
			Json.AddElement( "result", "failed" );
		}

		Database.commit();
		Database.disconnect();
	}
	catch ( string e ) {
		tryRollback();

		Json.AddElement( "message", e );
	}
	catch ( IException e ) {
		tryRollback();

		Json.AddElement( "message", e.what() );
	}

	print( Json.GetString() );
}


// without a database connection the rollback fails too, which must not hide the original error
private void tryRollback() {
	try {
		Database.rollback();
	}
	catch ( string e ) {
		// nothing to do here
	}
}
